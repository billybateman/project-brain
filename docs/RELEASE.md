# Beta release procedure

Our repository is `billybateman/project-brain`. The unscoped package `project-brain` currently belongs to a different repository and is deliberately rejected by the release script. The proposed publication name is `@billybateman/project-brain`; the owner must confirm the npm account actually controls this scope. The CLI binary remains `project-brain`; MCP is `project-brain-mcp`. Internal workspaces are private and are not separately published.

1. Confirm package name and account ownership. On the owner's own authenticated terminal, run `npm whoami` and check the proposed scope in npm account settings. Do not send tokens in chat or commit them to the repository.
2. Check the intended version and existing registry metadata. An npm 404 only means the package was not publicly available to that request; it is not a guarantee that registration will succeed.
3. Run `npm ci` and `npm run release -- --check`. The release check runs tests, packs only the assembled distribution, installs it into a separate temporary repository, exercises init/refresh/status/source lookup, makes a real MCP request, and audits the installed production dependencies. High or critical audit findings block the check. The check does not publish. To check a different approved package name, add `--name <package>`.
4. Verify the GitHub CI build and release checks on the merged commit. Review that the package contains only compiled implementation, docs, license, and declared npm dependencies, not secrets or private repository data. The repository currently declares MIT; publishing exposes the compiled implementation publicly.
5. Once explicitly approved, run the following in a fresh checkout of the reviewed commit from an authenticated account:

   ```sh
   npm run release -- --publish --confirm --name @billybateman/project-brain
   ```

   This uses the public registry and the beta dist-tag, not latest. The script checks authenticated identity and existing registry repository/version metadata, then reruns smoke checks. Actual publication is still subject to npm authorization and scope permissions. Never substitute the unrelated unscoped name. A successful publish is public and immutable per version.
6. Verify registry metadata and test installation in a separate project, then tag the reviewed source commit in Git.

For an upgrade, stop old background monitors, install the new version, run `project-brain sync` and verify `project-brain doctor`. Back up explicit memory before upgrades. Do not remove the entire brain directory to rebuild. For each release, coordinate version changes in the root and all private workspace manifests and lockfile. Use a new version if a version has already been published. Do not move the latest tag until stable release validation is complete.

CI never publishes automatically. A GitHub startup failure is a blocker until a successful workflow run is observed or the account's Actions configuration is repaired.
