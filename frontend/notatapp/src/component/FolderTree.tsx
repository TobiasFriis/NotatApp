import React from "react";
import type { Note } from "../types/Note";
import type { Folder } from "../types/Folder";
import { NoteService } from "../services/NoteService";
import { FolderService } from "../services/FolderService";
import {
    MdChevronRight,
    MdDescription,
    MdExpandMore,
    MdFolder,
    MdFolderOpen,
} from "react-icons/md";

export type DragItem = { type: "note" | "folder"; id: number };

type FolderTreeProps = {
    parentId: number | null;
    notes: Note[];
    folders: Folder[];
    selectedFolder: number | undefined;
    setSelectedFolder: (folderId: number | undefined) => void;
    openNoteId: number | undefined;
    openFolders: number[];
    toggleOpen: (folderId: number) => void;
    dragging: DragItem | undefined;
    setDragging: (item: DragItem | undefined) => void;
    dragOverId: number | undefined;
    setDragOverId: (folderId: number | undefined) => void;
    fetchNotes: () => void;
    fetchFolders: () => void;
    handleOpenNote: (note: Note) => void;
};

// True when candidateId is ancestorId itself or lies somewhere below it
const isDescendant = (
    folders: Folder[],
    ancestorId: number,
    candidateId: number,
): boolean => {
    let current: number | null | undefined = candidateId;
    while (current !== null && current !== undefined) {
        if (current === ancestorId) return true;
        current = folders.find((f) => f.id === current)?.parentId;
    }
    return false;
};

const FolderTree: React.FC<FolderTreeProps> = (props) => {
    const {
        parentId,
        notes,
        folders,
        selectedFolder,
        setSelectedFolder,
        openNoteId,
        openFolders,
        toggleOpen,
        dragging,
        setDragging,
        dragOverId,
        setDragOverId,
        fetchNotes,
        fetchFolders,
        handleOpenNote,
    } = props;

    const childFolders = folders.filter(
        (f) => (f.parentId ?? null) === parentId,
    );
    const childNotes = notes.filter((n) => (n.folderId ?? null) === parentId);
    if (
        parentId !== null &&
        childFolders.length === 0 &&
        childNotes.length === 0
    )
        return null;

    const canDropInto = (folderId: number) => {
        if (!dragging) return false;
        if (dragging.type === "note") {
            return (
                notes.find((n) => n.id === dragging.id)?.folderId !== folderId
            );
        }
        return !isDescendant(folders, dragging.id, folderId);
    };

    const handleDrop = async (folder: Folder) => {
        const item = dragging;
        setDragging(undefined);
        setDragOverId(undefined);
        if (!item || !canDropInto(folder.id)) return;

        try {
            if (item.type === "note") {
                await NoteService.update(
                    item.id,
                    undefined,
                    undefined,
                    folder.id,
                );
                fetchNotes();
            } else {
                const dragged = folders.find((f) => f.id === item.id);
                if (!dragged) return;
                await FolderService.update(dragged.id, dragged.name, folder.id);
                fetchFolders();
            }
        } catch (err) {
            console.error("Error: ", err);
        }
    };

    return (
        <ul className={parentId === null ? "tree" : "tree tree-nested"}>
            {childFolders.map((folder) => {
                const isOpen = openFolders.includes(folder.id);
                const isSelected = selectedFolder === folder.id;
                return (
                    <li key={`folder-${folder.id}`}>
                        <div
                            className={`tree-row ${isSelected ? "is-selected" : ""} ${dragOverId === folder.id ? "is-drop-target" : ""}`}
                            draggable={true}
                            onDragStart={(e) => {
                                e.stopPropagation();
                                e.dataTransfer.effectAllowed = "move";
                                // Defer: changing the DOM during dragstart can cancel the drag
                                setTimeout(() =>
                                    setDragging({
                                        type: "folder",
                                        id: folder.id,
                                    }),
                                );
                            }}
                            onDragEnd={() => {
                                setDragging(undefined);
                                setDragOverId(undefined);
                            }}
                            onDragOver={(e) => {
                                if (!canDropInto(folder.id)) return;
                                e.preventDefault();
                                e.stopPropagation();
                                if (dragOverId !== folder.id)
                                    setDragOverId(folder.id);
                            }}
                            onDragLeave={(e) => {
                                if (
                                    e.currentTarget.contains(
                                        e.relatedTarget as Node,
                                    )
                                )
                                    return;
                                if (dragOverId === folder.id)
                                    setDragOverId(undefined);
                            }}
                            onDrop={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleDrop(folder);
                            }}
                        >
                            <button
                                className="tree-chevron"
                                aria-label={`${isOpen ? "Collapse" : "Expand"} ${folder.name}`}
                                aria-expanded={isOpen}
                                onClick={() => toggleOpen(folder.id)}
                            >
                                {isOpen ? (
                                    <MdExpandMore aria-hidden />
                                ) : (
                                    <MdChevronRight aria-hidden />
                                )}
                            </button>
                            <button
                                className="tree-label"
                                aria-pressed={isSelected}
                                onClick={() =>
                                    setSelectedFolder(
                                        isSelected ? undefined : folder.id,
                                    )
                                }
                            >
                                {isOpen ? (
                                    <MdFolderOpen aria-hidden />
                                ) : (
                                    <MdFolder aria-hidden />
                                )}
                                <span className="tree-title">
                                    {folder.name}
                                </span>
                            </button>
                        </div>
                        {isOpen && (
                            <FolderTree {...props} parentId={folder.id} />
                        )}
                    </li>
                );
            })}
            {childNotes.map((note) => (
                <li key={`note-${note.id}`}>
                    <button
                        className="tree-row tree-label"
                        aria-current={
                            openNoteId === note.id ? "true" : undefined
                        }
                        draggable={true}
                        onDragStart={(e) => {
                            e.dataTransfer.effectAllowed = "move";
                            setTimeout(() =>
                                setDragging({ type: "note", id: note.id }),
                            );
                        }}
                        onDragEnd={() => {
                            setDragging(undefined);
                            setDragOverId(undefined);
                        }}
                        onClick={() => handleOpenNote(note)}
                    >
                        <MdDescription aria-hidden />
                        <span className="tree-title">
                            {note.title || "Untitled"}
                        </span>
                    </button>
                </li>
            ))}
        </ul>
    );
};

export default FolderTree;
