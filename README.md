# Orca Quintolabs

This fork of Orca organizes work around local folders. Each workspace is tied to one unique folder, regardless of whether it contains Git repositories. A workspace can have multiple independent Claude or Codex sessions running concurrently, with sessions kept until manually deleted and an option to fork a conversation. The sidebar groups sessions by workspace and shows their activity and unread responses. Workspaces do not create worktrees or branches, display repository or branch information, or provide merge flows.

## Install from the terminal

On an Apple Silicon Mac, you can install the prebuilt app from the terminal. You need Git and access to this repository through the configured `github.com-ql` SSH profile. Run:

```sh
git clone git@github.com-ql:quintolabs-es/orca.git
cd orca
./install.sh
```

The app is installed at `~/Applications/Orca Quintolabs.app`. It is an ad-hoc-signed development build and is not notarized. To update an existing installation, quit the app and run `./install.sh --update`; your workspaces and sessions are preserved.

The original Orca README is available in [README.ORCA.md](README.ORCA.md).
