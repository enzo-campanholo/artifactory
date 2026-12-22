{
  description = "artifactory dev shell for NixOS. CI and cloud sessions don't use it.";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs =
    { nixpkgs, ... }:
    let
      system = "x86_64-linux";
      pkgs = nixpkgs.legacyPackages.${system};
    in
    {
      # npm's workerd binary is dynamically linked, so the Worker tests and `pnpm dev:worker` need
      # `programs.nix-ld.enable = true` on the machine.
      devShells.${system}.default = pkgs.mkShell {
        packages = [
          pkgs.nodejs_22
          pkgs.pnpm
          pkgs.chromium
        ];
        CHROME_PATH = "${pkgs.chromium}/bin/chromium";
      };
    };
}
