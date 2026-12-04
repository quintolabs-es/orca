# Orca Quintolabs

This fork of Orca organizes work around local folders. Each workspace is tied to one unique folder, regardless of whether it contains Git repositories. A workspace can have multiple independent Claude or Codex sessions running concurrently, with sessions kept until manually deleted and an option to fork a conversation. The sidebar groups sessions by workspace and shows their activity and unread responses. Workspaces do not create worktrees or branches, display repository or branch information, or provide merge flows.

## Installation

```sh
git clone git@github.com-ql:quintolabs-es/orca.git
cd orca
./install.sh
```

To update, quit the app and run:

```sh
./install.sh --update
```

The original Orca README is available in [README.ORCA.md](README.ORCA.md).
