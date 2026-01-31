import {
  ActionPanel,
  Action,
  List,
  getPreferenceValues,
  showToast,
  Toast,
  Icon,
  open,
  getApplications,
} from "@raycast/api";
import { useEffect, useState } from "react";
import { readdirSync, statSync, existsSync } from "fs";
import { homedir } from "os";
import { join, basename, dirname } from "path";

interface Preferences {
  projectDirs: string;
}

interface Project {
  name: string;
  path: string;
  parentDir: string;
}

interface Editor {
  name: string;
  bundleId: string;
  icon: Icon;
}

// Editor configurations with their bundle IDs
const EDITORS: Editor[] = [
  { name: "Cursor", bundleId: "com.todesktop.230313mzl4w4u92", icon: Icon.Code },
  { name: "VS Code", bundleId: "com.microsoft.VSCode", icon: Icon.Code },
  { name: "Zed", bundleId: "dev.zed.Zed", icon: Icon.Code },
  { name: "Xcode", bundleId: "com.apple.dt.Xcode", icon: Icon.Hammer },
  { name: "Terminal", bundleId: "com.apple.Terminal", icon: Icon.Terminal },
];

function expandPath(path: string): string {
  if (path.startsWith("~")) {
    return join(homedir(), path.slice(1));
  }
  return path;
}

function formatParentDir(path: string): string {
  const parent = dirname(path);
  const home = homedir();
  if (parent.startsWith(home)) {
    return "~" + parent.slice(home.length);
  }
  return parent;
}

function getProjects(projectDirs: string): Project[] {
  const dirs = projectDirs.split(",").map((d) => expandPath(d.trim()));
  const projects: Project[] = [];
  const seen = new Set<string>();

  for (const dir of dirs) {
    if (!existsSync(dir)) continue;

    try {
      const entries = readdirSync(dir);
      for (const entry of entries) {
        const fullPath = join(dir, entry);
        try {
          const stat = statSync(fullPath);
          if (stat.isDirectory() && !entry.startsWith(".") && !seen.has(fullPath)) {
            seen.add(fullPath);
            projects.push({
              name: basename(fullPath),
              path: fullPath,
              parentDir: formatParentDir(fullPath),
            });
          }
        } catch {
          // Skip entries we can't stat
        }
      }
    } catch {
      // Skip directories we can't read
    }
  }

  // Sort alphabetically by name (case-insensitive)
  return projects.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
}

// Second screen: Editor selection
function EditorList({ project }: { project: Project }) {
  const [installedEditors, setInstalledEditors] = useState<Editor[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadEditors() {
      const apps = await getApplications();
      const appBundleIds = new Set(apps.map((app) => app.bundleId));
      const available = EDITORS.filter((editor) => appBundleIds.has(editor.bundleId));
      setInstalledEditors(available);
      setIsLoading(false);
    }
    loadEditors();
  }, []);

  async function openProject(bundleId: string) {
    try {
      await open(project.path, bundleId);
    } catch (error) {
      showToast({
        style: Toast.Style.Failure,
        title: "Failed to open project",
        message: String(error),
      });
    }
  }

  return (
    <List isLoading={isLoading} navigationTitle={project.name} searchBarPlaceholder="Select editor...">
      {installedEditors.map((editor) => (
        <List.Item
          key={editor.bundleId}
          title={editor.name}
          icon={editor.icon}
          actions={
            <ActionPanel>
              <Action title={`Open in ${editor.name}`} icon={editor.icon} onAction={() => openProject(editor.bundleId)} />
            </ActionPanel>
          }
        />
      ))}
      {!isLoading && installedEditors.length === 0 && (
        <List.EmptyView title="No Editors Found" description="Install Cursor, VS Code, Zed, or Xcode" icon={Icon.Code} />
      )}
    </List>
  );
}

// First screen: Project selection
export default function Command() {
  const preferences = getPreferenceValues<Preferences>();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const foundProjects = getProjects(preferences.projectDirs);
    setProjects(foundProjects);
    setIsLoading(false);
  }, [preferences.projectDirs]);

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Search projects...">
      {projects.length === 0 && !isLoading ? (
        <List.EmptyView
          title="No Projects Found"
          description="Check your Project Directories preference"
          icon={Icon.Folder}
        />
      ) : (
        projects.map((project) => (
          <List.Item
            key={project.path}
            title={project.name}
            subtitle={project.parentDir}
            icon={Icon.Folder}
            actions={
              <ActionPanel>
                <Action.Push title="Select Editor" icon={Icon.Code} target={<EditorList project={project} />} />
                <Action.ShowInFinder path={project.path} shortcut={{ modifiers: ["cmd"], key: "f" }} />
                <Action.CopyToClipboard title="Copy Path" content={project.path} shortcut={{ modifiers: ["cmd"], key: "c" }} />
              </ActionPanel>
            }
          />
        ))
      )}
    </List>
  );
}
