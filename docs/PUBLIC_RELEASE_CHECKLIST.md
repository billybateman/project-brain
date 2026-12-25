# Public repository readiness checklist

Complete this checklist in a trusted local clone before changing visibility. A clean working tree or a successful npm publish is not a full history audit.

- [ ] Fetch all branches and tags; inspect the complete reachable Git history, including old branches and commit messages, using a maintained secret scanner such as Gitleaks.
- [ ] Scan the working tree as well. Review findings privately; revoke/rotate exposed credentials before any history remediation. Ignore rules do not remove historical content.
- [ ] Review author/committer email privacy, contributor consent, third-party code and asset licenses, old branches/tags, issue and PR discussion, wikis, releases and attachments.
- [ ] Review Actions logs and artifacts for sensitive data, especially historical runs. Remove obsolete release credentials if no longer needed and review workflow permissions and environments.
- [ ] Run `npm ci`, `npm test` and `npm run release -- --check` on the reviewed source. Confirm CI succeeds. Review development and runtime dependency advisories separately.
- [ ] Verify scoped npm package metadata, license and dist-tags; do not republish an existing version. Confirm links and documentation.
- [ ] Enable appropriate repository protections, dependency alerts, secret scanning/push protection and private vulnerability reporting when available. Recheck protections after the visibility change.
- [ ] Owner explicitly approves publication of source, reachable history and associated repository material. Keep the repository private until these checks have passed.

Example local history scan (install Gitleaks from its official distribution first):

```sh
git fetch --all --tags --prune
gitleaks git --redact --log-opts="--all" .
gitleaks dir --redact .
```

A clean scan is helpful evidence, not proof that no sensitive material exists. Review results locally and do not commit scanner reports. See [GitHub's visibility consequences](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility).
