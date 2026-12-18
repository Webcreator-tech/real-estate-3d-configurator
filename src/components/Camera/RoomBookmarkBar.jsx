import React from "react";
import { CAMERA_BOOKMARKS, requestCameraBookmark } from "./cameraBookmarks";

export default function RoomBookmarkBar() {
  return (
    <nav className="room-bookmark-bar" aria-label="Room camera bookmarks">
      <span className="room-bookmark-title">Fly to</span>
      {CAMERA_BOOKMARKS.map(({ id, label }) => (
        <button key={id} type="button" onClick={() => requestCameraBookmark(id)}>
          {label}
        </button>
      ))}
    </nav>
  );
}
