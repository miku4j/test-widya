{
  description = "Transaksi App - transaction management system";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs =
    { self, nixpkgs, flake-utils }:
    flake-utils.lib.eachDefaultSystem (
      system:
      let
        pkgs = import nixpkgs { inherit system; };
      in
      {
        devShells.default = pkgs.mkShell {
          name = "transaksi-app";

          packages = with pkgs; [
            nodejs_26
          ];

          shellHook = ''
            echo "Transaksi App devshell — Node.js $(node --version)"
          '';
        };
      }
    );
}
