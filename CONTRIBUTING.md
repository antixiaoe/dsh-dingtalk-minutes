# Contributing

## Development

Use Node.js 22 or newer and a compatible DeepSeek Harness profile.

```sh
npm run check
npm test
npm pack --dry-run
```

Do not commit credentials, access tokens, signed media URLs, real recordings, transcripts, or the local archive. Tests must use synthetic data and owned temporary directories.

## Changes

- Preserve the distinction between transcript summaries and full ASR.
- Document any new file write, external host, credential, or permission in the README, Security, and Privacy documents.
- Keep install-time scripts out of the package unless a reviewed native dependency genuinely requires one.
- Update tests, compatibility evidence, locale resources, and the changelog for behavior changes.

Use the repository's ordinary issue and pull-request flow once the public repository URL is configured.
