# Security policy

## Supported versions

Project Brain is in beta. Security fixes are intended for the current development branch and subsequent beta releases; there is no guaranteed support schedule.

## Reporting vulnerabilities

Prefer GitHub's private vulnerability reporting feature on this repository when available. If it is not enabled, request a private communication channel from the maintainer without revealing the vulnerability in a public issue. Include the affected version, sanitized reproduction steps, impact and any suggested mitigation. Do not include actual credentials, private repository contents or personal information. Do not file sensitive reports publicly.

## Safe use

Run the CLI and stdio MCP server with the minimum local privileges needed, against trusted repositories. Treat indexed content and AI outputs as untrusted. Generated intelligence may include source-derived metadata, Git history and user-provided memory; do not upload it without reviewing it. Exclusions and static analysis are not comprehensive secret detection. Do not expose the local MCP server directly to an untrusted network. Back up explicit memory before upgrading, and verify source evidence before acting.
