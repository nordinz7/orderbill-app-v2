const { execFileSync } = require('node:child_process');

/** Short hash of the code being run, ending in "-dirty" when it has uncommitted changes. */
function readCommit() {
  // Cloud builds may not have the git history, but they are told the commit.
  const built = process.env.EAS_BUILD_GIT_COMMIT_HASH;
  if (built) return built.slice(0, 7);
  try {
    return execFileSync(
      'git',
      ['describe', '--always', '--dirty', '--exclude=*', '--abbrev=7'],
      { cwd: __dirname, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    ).trim();
  } catch {
    return null;
  }
}

/** Adds the commit to app.json, which holds everything else. */
module.exports = ({ config }) => ({
  ...config,
  extra: { ...config.extra, commit: readCommit() },
});
