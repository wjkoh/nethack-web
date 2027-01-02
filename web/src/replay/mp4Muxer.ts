/**
 * Zero-dependency ISO-BMFF (MP4) muxer for H.264 / AVC video streams produced
 * by WebCodecs VideoEncoder. Produces fast-start (`ftyp` -> `moov` -> `mdat`)
 * MP4 files playable natively in macOS QuickTime, Safari, Chrome, iOS, VLC,
 * Discord, X, and ffmpeg/ffprobe.
 */

export interface Mp4Sample {
  data: Uint8Array;
  durationTicks: number;
  isKeyframe: boolean;
}

function u32(val: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, val >>> 0, false);
  return b;
}

function u16(val: number): Uint8Array {
  const b = new Uint8Array(2);
  new DataView(b.buffer).setUint16(0, val & 0xffff, false);
  return b;
}

function ascii(s: string): Uint8Array {
  const b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 0x7f;
  return b;
}

function concatBytes(...parts: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const p of parts) total += p.byteLength;
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.byteLength;
  }
  return out;
}

function box(type: string, ...payloads: Uint8Array[]): Uint8Array {
  const body = concatBytes(...payloads);
  return concatBytes(u32(8 + body.byteLength), ascii(type), body);
}

function fullBox(type: string, version: number, flags: number, ...payloads: Uint8Array[]): Uint8Array {
  const vf = new Uint8Array(4);
  vf[0] = version & 0xff;
  vf[1] = (flags >>> 16) & 0xff;
  vf[2] = (flags >>> 8) & 0xff;
  vf[3] = flags & 0xff;
  return box(type, vf, ...payloads);
}

/**
 * Split an Annex-B H.264 byte buffer (00 00 01 or 00 00 00 01 start codes)
 * into raw NAL units. Returns null if the buffer does not start with an
 * Annex-B start code (already AVCC length-prefixed).
 */
export function splitAnnexBNalus(data: Uint8Array): Uint8Array[] | null {
  if (data.byteLength < 4) return null;
  let lead = 0;
  while (lead < data.byteLength && data[lead] === 0) lead++;
  // Legal H.264 Annex-B start code: >= 2 zero bytes followed by 0x01
  if (lead < 2 || lead >= data.byteLength || data[lead] !== 1) return null;

  const nalus: Uint8Array[] = [];
  let i = lead >= 3 ? lead - 3 : lead - 2;
  const n = data.byteLength;
  while (i < n) {
    let scLen = 0;
    if (i + 3 < n && data[i] === 0 && data[i + 1] === 0 && data[i + 2] === 0 && data[i + 3] === 1) {
      scLen = 4;
    } else if (i + 2 < n && data[i] === 0 && data[i + 1] === 0 && data[i + 2] === 1) {
      scLen = 3;
    }
    if (scLen === 0) {
      i++;
      continue;
    }
    const start = i + scLen;
    let end = start;
    while (end < n) {
      if (
        (end + 3 < n && data[end] === 0 && data[end + 1] === 0 && data[end + 2] === 0 && data[end + 3] === 1) ||
        (end + 2 < n && data[end] === 0 && data[end + 1] === 0 && data[end + 2] === 1)
      ) {
        break;
      }
      end++;
    }
    if (end > start) {
      nalus.push(data.subarray(start, end));
    }
    i = end;
  }
  return nalus;
}

/** Build an ISO/IEC 14496-15 AVCDecoderConfigurationRecord (`avcC` body) from SPS and PPS NALUs. */
export function buildAvcC(sps: Uint8Array, pps: Uint8Array): Uint8Array {
  const profile = sps.byteLength > 1 ? sps[1] : 0x42;
  const compat = sps.byteLength > 2 ? sps[2] : 0x00;
  const level = sps.byteLength > 3 ? sps[3] : 0x28;
  const needsHighExt = profile === 100 || profile === 110 || profile === 122 || profile === 144;
  return concatBytes(
    new Uint8Array([
      1, // configurationVersion
      profile,
      compat,
      level,
      0xff, // lengthSizeMinusOne = 3 (4-byte NALU lengths)
      0xe1, // numOfSequenceParameterSets = 1
    ]),
    u16(sps.byteLength),
    sps,
    new Uint8Array([1]), // numOfPictureParameterSets = 1
    u16(pps.byteLength),
    pps,
    needsHighExt ? new Uint8Array([0xfd, 0xf8, 0xf8, 0x00]) : new Uint8Array(0)
  );
}

/** Convert an Annex-B frame into 4-byte length-prefixed AVCC sample bytes, stripping in-band SPS/PPS/AUD per ISO 14496-15 avc1. */
function annexBToAvcc(nalus: Uint8Array[]): { avcc: Uint8Array; sps: Uint8Array | null; pps: Uint8Array | null } {
  let sps: Uint8Array | null = null;
  let pps: Uint8Array | null = null;
  const parts: Uint8Array[] = [];
  for (const nalu of nalus) {
    const naluType = nalu[0] & 0x1f;
    if (naluType === 7) {
      if (!sps) sps = nalu;
      continue;
    }
    if (naluType === 8) {
      if (!pps) pps = nalu;
      continue;
    }
    if (naluType === 9) continue; // Access Unit Delimiter
    parts.push(u32(nalu.byteLength), nalu);
  }
  return { avcc: concatBytes(...parts), sps, pps };
}

export class Mp4VideoMuxer {
  private readonly width: number;
  private readonly height: number;
  private readonly timescale: number;
  private readonly samples: Mp4Sample[] = [];
  private avcC: Uint8Array | null = null;
  private isAvccStream: boolean;

  constructor(width: number, height: number, timescale = 90000, isAvccStream = false) {
    this.width = width;
    this.height = height;
    this.timescale = timescale;
    this.isAvccStream = isAvccStream;
  }

  public setAvcDecoderConfig(description: Uint8Array): void {
    // WebCodecs `avc` format provides raw avcC box payload directly in metadata.decoderConfig.description.
    if (description.byteLength >= 7 && description[0] === 1) {
      this.avcC = new Uint8Array(description);
      this.isAvccStream = true;
      return;
    }
    // If Annex-B SPS/PPS were passed instead, parse them cleanly.
    const nalus = splitAnnexBNalus(description);
    if (nalus) {
      const { sps, pps } = annexBToAvcc(nalus);
      if (sps && pps) this.avcC = buildAvcC(sps, pps);
    }
  }

  public addSample(rawChunk: Uint8Array, durationTicks: number, isKeyframe: boolean): void {
    let sampleBytes = rawChunk;
    // Never run Annex-B start-code splitting on native AVCC streams: a 256..511-byte
    // AVCC NALU length prefix (00 00 01 XX) looks identical to a 3-byte Annex-B start code!
    if (!this.isAvccStream) {
      const nalus = splitAnnexBNalus(rawChunk);
      if (nalus && nalus.length > 0) {
        const conv = annexBToAvcc(nalus);
        if (!this.avcC && conv.sps && conv.pps) {
          this.avcC = buildAvcC(conv.sps, conv.pps);
        }
        sampleBytes = conv.avcc;
      }
    }
    this.samples.push({
      data: sampleBytes,
      durationTicks: Math.max(1, Math.round(durationTicks)),
      isKeyframe,
    });
  }

  public finalize(): Uint8Array {
    if (this.samples.length === 0) {
      throw new Error("Mp4VideoMuxer: cannot finalize with zero video samples");
    }
    if (!this.avcC) {
      throw new Error("Mp4VideoMuxer: missing H.264 decoder configuration (avcC / SPS+PPS)");
    }
    const avcCBody = this.avcC;

    let totalDuration = 0;
    const syncSampleNums: number[] = [];
    for (let i = 0; i < this.samples.length; i++) {
      totalDuration += this.samples[i].durationTicks;
      if (this.samples[i].isKeyframe) syncSampleNums.push(i + 1);
    }
    if (syncSampleNums.length === 0) syncSampleNums.push(1);

    const ftyp = box("ftyp", ascii("isom"), u32(0x00000200), ascii("isom"), ascii("iso2"), ascii("avc1"), ascii("mp41"));

    // Build sample table boxes
    // stsd -> avc1 -> avcC
    const avc1Header = new Uint8Array(78);
    const avc1View = new DataView(avc1Header.buffer);
    avc1View.setUint16(6, 1, false); // data_reference_index = 1
    avc1View.setUint16(24, this.width, false);
    avc1View.setUint16(26, this.height, false);
    avc1View.setUint32(28, 0x00480000, false); // horizresolution 72 dpi
    avc1View.setUint32(32, 0x00480000, false); // vertresolution 72 dpi
    avc1View.setUint16(40, 1, false); // frame_count = 1
    avc1View.setUint16(74, 0x0018, false); // depth = 24
    avc1View.setInt16(76, -1, false); // pre_defined = -1
    const avcCBox = box("avcC", avcCBody);
    const avc1Box = box("avc1", avc1Header, avcCBox);
    const stsd = fullBox("stsd", 0, 0, u32(1), avc1Box);

    // stts (run-length encoded sample durations; single pre-allocated buffer avoids call-stack overflow on long replays)
    const sttsRuns: Array<[number, number]> = [];
    for (const s of this.samples) {
      const last = sttsRuns[sttsRuns.length - 1];
      if (last && last[1] === s.durationTicks) last[0]++;
      else sttsRuns.push([1, s.durationTicks]);
    }
    const sttsBuf = new Uint8Array(4 + sttsRuns.length * 8);
    const sttsView = new DataView(sttsBuf.buffer);
    sttsView.setUint32(0, sttsRuns.length, false);
    for (let i = 0; i < sttsRuns.length; i++) {
      sttsView.setUint32(4 + i * 8, sttsRuns[i][0], false);
      sttsView.setUint32(8 + i * 8, sttsRuns[i][1], false);
    }
    const stts = fullBox("stts", 0, 0, sttsBuf);

    // stss (sync/keyframe table)
    const stssBuf = new Uint8Array(4 + syncSampleNums.length * 4);
    const stssView = new DataView(stssBuf.buffer);
    stssView.setUint32(0, syncSampleNums.length, false);
    for (let i = 0; i < syncSampleNums.length; i++) {
      stssView.setUint32(4 + i * 4, syncSampleNums[i], false);
    }
    const stss = fullBox("stss", 0, 0, stssBuf);

    // stsc (all samples in 1 single contiguous chunk)
    const stsc = fullBox("stsc", 0, 0, u32(1), u32(1), u32(this.samples.length), u32(1));

    // stsz (per-sample byte sizes)
    const stszBuf = new Uint8Array(8 + this.samples.length * 4);
    const stszView = new DataView(stszBuf.buffer);
    stszView.setUint32(0, 0, false);
    stszView.setUint32(4, this.samples.length, false);
    for (let i = 0; i < this.samples.length; i++) {
      stszView.setUint32(8 + i * 4, this.samples[i].data.byteLength, false);
    }
    const stsz = fullBox("stsz", 0, 0, stszBuf);

    const buildMoov = (chunkOffset: number): Uint8Array => {
      const stco = fullBox("stco", 0, 0, u32(1), u32(chunkOffset));
      const stbl = box("stbl", stsd, stts, stss, stsc, stsz, stco);

      const urlBox = fullBox("url ", 0, 1); // self-contained flag = 1
      const dref = fullBox("dref", 0, 0, u32(1), urlBox);
      const dinf = box("dinf", dref);
      const vmhd = fullBox("vmhd", 0, 1, new Uint8Array(8));
      const minf = box("minf", vmhd, dinf, stbl);

      // mdhd (v0)
      const mdhd = fullBox(
        "mdhd",
        0,
        0,
        u32(0), // creation_time
        u32(0), // modification_time
        u32(this.timescale),
        u32(totalDuration),
        u16(0x55c4), // language = 'und'
        u16(0)
      );
      const hdlr = fullBox(
        "hdlr",
        0,
        0,
        u32(0),
        ascii("vide"),
        u32(0),
        u32(0),
        u32(0),
        ascii("NetHackWebVideo\0")
      );
      const mdia = box("mdia", mdhd, hdlr, minf);

      // tkhd (v0, flags = 3: track enabled + in movie)
      const unityMatrix = concatBytes(
        u32(0x00010000), u32(0), u32(0),
        u32(0), u32(0x00010000), u32(0),
        u32(0), u32(0), u32(0x40000000)
      );
      const tkhd = fullBox(
        "tkhd",
        0,
        3,
        u32(0), // creation_time
        u32(0), // modification_time
        u32(1), // track_id
        u32(0), // reserved
        u32(totalDuration),
        u32(0), u32(0), // reserved
        u16(0), u16(0), u16(0), u16(0), // layer, altGroup, volume, reserved
        unityMatrix,
        u32((this.width & 0xffff) << 16),
        u32((this.height & 0xffff) << 16)
      );
      const trak = box("trak", tkhd, mdia);

      // mvhd (v0)
      const mvhd = fullBox(
        "mvhd",
        0,
        0,
        u32(0),
        u32(0),
        u32(this.timescale),
        u32(totalDuration),
        u32(0x00010000), // rate 1.0
        u16(0x0100), // volume 1.0
        u16(0),
        u32(0), u32(0),
        unityMatrix,
        new Uint8Array(24), // pre_defined
        u32(2) // next_track_id
      );

      return box("moov", mvhd, trak);
    };

    // Fast-start layout: ftyp -> moov -> mdat. Compute exact moov length first.
    const moovProbe = buildMoov(0);
    const mdatHeaderSize = 8;
    const chunkOffset = ftyp.byteLength + moovProbe.byteLength + mdatHeaderSize;
    const moov = buildMoov(chunkOffset);

    let mdatPayloadLen = 0;
    for (const s of this.samples) mdatPayloadLen += s.data.byteLength;
    const mdatHeader = concatBytes(u32(mdatHeaderSize + mdatPayloadLen), ascii("mdat"));

    const out = new Uint8Array(ftyp.byteLength + moov.byteLength + mdatHeader.byteLength + mdatPayloadLen);
    let pos = 0;
    out.set(ftyp, pos); pos += ftyp.byteLength;
    out.set(moov, pos); pos += moov.byteLength;
    out.set(mdatHeader, pos); pos += mdatHeader.byteLength;
    for (const s of this.samples) {
      out.set(s.data, pos);
      pos += s.data.byteLength;
    }
    return out;
  }
}
