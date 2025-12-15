#!/bin/bash
# Project Finder - Select project first, then choose IDE

# ============================================================
# CONFIGURATION
# ============================================================

# Parent directories - all subdirectories become projects
PROJECT_DIRS=(
    "$HOME/projects"
    "$HOME/vendorvue"
)

# Individual projects (optional - in addition to PROJECT_DIRS)
PROJECTS=(
    # "$HOME/some/specific/project"
)

# Launcher (walker, rofi, dmenu, wofi, fuzzel, etc.)
LAUNCHER="walker"
LAUNCHER_ARGS="--dmenu"

# ============================================================
# SCRIPT - No need to edit below
# ============================================================

has_command() {
    command -v "$1" >/dev/null 2>&1
}

has_command "$LAUNCHER" || { echo "$LAUNCHER is required"; exit 1; }

# Get installed editors (with Nerd Font icons)
get_editors() {
    has_command cursor && echo $'\U000f1127 Cursor'
    has_command code && echo $'\U000f0610 VS Code'
    has_command zeditor && echo $'\U000f16a6 Zed'
    has_command antigravity && echo $'\U000f0eb9 Antigravity'
    has_command nvim && echo $'\ue7c5 Neovim'
}

# Map display name to command
get_command() {
    case "$1" in
        *Cursor*) echo "cursor" ;;
        *"VS Code"*) echo "code" ;;
        *Zed*) echo "zeditor" ;;
        *Antigravity*) echo "antigravity" ;;
        *Neovim*) echo "nvim" ;;
        *) echo "" ;;
    esac
}

# Select IDE
select_ide() {
    local editors=$(get_editors)
    [[ -z "$editors" ]] && { echo "No editors found." >&2; exit 1; }
    
    local count=$(echo "$editors" | wc -l)
    if [[ $count -eq 1 ]]; then
        get_command "$editors"
        return
    fi
    
    local selected=$($LAUNCHER $LAUNCHER_ARGS -p "Open with…" <<< "$editors")
    [[ -z "$selected" ]] && exit 0
    
    get_command "$selected"
}

# Format parent dir with ~ for HOME
format_parent() {
    local parent=$(dirname "$1")
    echo "${parent/#$HOME/\~}"
}

# Build project list (display|path)
get_project_list() {
    local seen=()
    
    # Add all subdirectories from PROJECT_DIRS
    for dir in "${PROJECT_DIRS[@]}"; do
        [[ ! -d "$dir" ]] && continue
        for project in "$dir"/*/; do
            [[ -d "$project" ]] || continue
            project="${project%/}"  # Remove trailing slash
            local name=$(basename "$project")
            local parent=$(format_parent "$project")
            echo "${name} (${parent})|$project"
            seen+=("$project")
        done
    done
    
    # Add individual PROJECTS (if not already added)
    for path in "${PROJECTS[@]}"; do
        [[ -d "$path" ]] || continue
        [[ " ${seen[*]} " =~ " $path " ]] && continue
        local name=$(basename "$path")
        local parent=$(format_parent "$path")
        echo "${name} (${parent})|$path"
    done
}

# Main
main() {
    local projects=$(get_project_list)
    [[ -z "$projects" ]] && { echo "No projects found." >&2; exit 0; }
    
    # Select project
    local selected=$(echo "$projects" | cut -d'|' -f1 | $LAUNCHER $LAUNCHER_ARGS -p "Select project…")
    [[ -z "$selected" ]] && exit 0
    
    # Get path
    local project_path=$(echo "$projects" | awk -F'|' -v sel="$selected" '$1 == sel {print $2; exit}')
    [[ -z "$project_path" ]] && { echo "Project not found." >&2; exit 1; }
    
    # Select IDE
    local ide=$(select_ide)
    [[ -z "$ide" ]] && exit 0
    
    # Open
    "$ide" "$project_path"
}

main

