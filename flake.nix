{
  description = "nethack-web: NetHack 5.0.1 compiled to WebAssembly with a WebGL2 Shader-Core Pixel Art engine and dual keyboard/mouse/touch controls";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
  };

  outputs = {
    self,
    nixpkgs,
  }: let
    supportedSystems = ["x86_64-linux" "aarch64-linux" "x86_64-darwin" "aarch64-darwin"];
    forEachSupportedSystem = f:
      nixpkgs.lib.genAttrs supportedSystems (system:
        f {
          pkgs = import nixpkgs {inherit system;};
          inherit system;
        });
  in {
    devShells = forEachSupportedSystem ({pkgs, ...}: {
      default = pkgs.mkShell {
        packages = with pkgs; [
          emscripten
          gnumake
          clang
          pkg-config
          nodejs_22
          pnpm
          go-task
          git
          jq
          python3
          python3Packages.pillow
        ];

        shellHook = ''
          export EM_CACHE="$PWD/.cache/emscripten"
          mkdir -p "$EM_CACHE"
        '';
      };
    });
  };
}
