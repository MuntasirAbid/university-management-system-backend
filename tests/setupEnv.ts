// Deterministic config for tests; runs before any app module is imported.
process.env.NODE_ENV = "test";
process.env.BCRYPT_SALT_ROUND = "4";
process.env.JWT_ACCESS_SECRET = "test-access-secret";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret";
process.env.JWT_ACCESS_EXPIRES_IN = "1h";
process.env.JWT_REFRESH_EXPIRES_IN = "1d";

// An x64 Node running under Rosetta on Apple Silicon would download an x64
// mongod that cannot start; ask mongodb-memory-server for the arm64 build.
if (process.platform === "darwin" && !process.env.MONGOMS_ARCH) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { execSync } = require("child_process");
    const translated = execSync("sysctl -n sysctl.proc_translated", {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
    if (translated === "1") process.env.MONGOMS_ARCH = "arm64";
  } catch {
    // not Rosetta, keep the default
  }
}
