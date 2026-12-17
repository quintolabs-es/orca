# Orca Quintolabs

This fork of Orca organizes work around local folders. Each workspace is tied to one unique folder, regardless of whether it contains Git repositories. A workspace can have multiple independent Claude or Codex sessions running concurrently, with sessions kept until manually deleted and an option to fork a conversation. The sidebar groups sessions by workspace and shows their activity and unread responses. Workspaces do not create worktrees or branches, display repository or branch information, or provide merge flows.

## Installation

Run from any folder:

```sh
tmp=$(mktemp -d) && git clone -q --depth 1 --filter=blob:none --no-checkout git@github.com-ql:quintolabs-es/orca.git "$tmp" && git -C "$tmp" show HEAD:install.sh | sh; rm -rf "$tmp"
```

To update, quit the app and run:

```sh
tmp=$(mktemp -d) && git clone -q --depth 1 --filter=blob:none --no-checkout git@github.com-ql:quintolabs-es/orca.git "$tmp" && git -C "$tmp" show HEAD:install.sh | sh -s -- --update; rm -rf "$tmp"
```

The original Orca README is available in [README.ORCA.md](README.ORCA.md).
