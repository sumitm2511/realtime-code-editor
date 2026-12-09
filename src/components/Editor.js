import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import Codemirror from 'codemirror';
import * as Y from 'yjs';
import { CodemirrorBinding } from 'y-codemirror';
import {
  Awareness,
  encodeAwarenessUpdate,
  applyAwarenessUpdate,
  removeAwarenessStates,
} from 'y-protocols/awareness';
import 'codemirror/lib/codemirror.css';
import 'codemirror/theme/dracula.css';
import 'codemirror/addon/edit/closetag';
import 'codemirror/addon/edit/closebrackets';
import './RemoteCursors.css';
import ACTIONS from '../Actions';
import { getUserColor } from '../userColor';
import { DEFAULT_LANGUAGE, getLanguage } from '../languages';

// Marks updates that came from the server, so we don't send them back
const REMOTE = 'remote';

export const Editor = forwardRef(({ socket, roomId, username, onCodeChange, onLanguageChange }, ref) => {
  const editorRef = useRef(null);
  const textareaRef = useRef(null);
  // Shared room settings (a Yjs map), e.g. { language: 'python' }
  const settingsRef = useRef(null);

  // Always hold the latest callback, so the CodeMirror handler never uses a stale one
  const onCodeChangeRef = useRef(onCodeChange);
  onCodeChangeRef.current = onCodeChange;
  const onLanguageChangeRef = useRef(onLanguageChange);
  onLanguageChangeRef.current = onLanguageChange;

  // Lets the parent (EditorPage) change the language: editorApi.current.setLanguage('python')
  useImperativeHandle(ref, () => ({
    setLanguage: (languageId) => {
      // Writing to the shared map syncs it to everyone through Yjs
      settingsRef.current?.set('language', languageId);
    },
  }));

  // 1. Create the CodeMirror editor once, and clean it up on unmount
  useEffect(() => {
    const editor = Codemirror.fromTextArea(textareaRef.current, {
      mode: getLanguage(DEFAULT_LANGUAGE).mode,
      theme: 'dracula',
      autoCloseTags: true,
      autoCloseBrackets: true,
      lineNumbers: true,
    });
    editorRef.current = editor;

    // Keep the parent informed of the current code (useful for later features)
    editor.on('change', (instance) => {
      onCodeChangeRef.current?.(instance.getValue());
    });

    return () => {
      editor.toTextArea();
      editorRef.current = null;
    };
  }, []);

  // 2. Connect the editor to a shared Yjs document once the socket exists.
  //    Yjs sends only the small change (not the whole file) and merges
  //    edits from different users, so nobody's typing gets overwritten
  //    and your cursor stays where it is.
  useEffect(() => {
    if (!socket || !editorRef.current) return;

    const ydoc = new Y.Doc();
    const ytext = ydoc.getText('code');
    const settings = ydoc.getMap('settings');
    settingsRef.current = settings;

    // When the room's language changes (by us or anyone else), switch highlighting
    const applyLanguage = () => {
      const languageId = settings.get('language') || DEFAULT_LANGUAGE;
      editorRef.current?.setOption('mode', getLanguage(languageId).mode);
      onLanguageChangeRef.current?.(languageId);
    };
    settings.observe(applyLanguage);
    applyLanguage();

    // "Awareness" = short-lived info about each user: name, colour, cursor.
    // y-codemirror reads it to draw the other users' cursors.
    const awareness = new Awareness(ydoc);
    const user = { name: username, color: getUserColor(username) };
    awareness.setLocalStateField('user', user);

    const binding = new CodemirrorBinding(ytext, editorRef.current, awareness);

    // ---- Document changes ----

    // Our own edits -> send to the server
    const onLocalUpdate = (update, origin) => {
      if (origin !== REMOTE) {
        socket.emit(ACTIONS.YJS_UPDATE, { roomId, update });
      }
    };
    ydoc.on('update', onLocalUpdate);

    // When we join: load the room's document from the server, then send back
    // anything we have that the server doesn't (e.g. after a server restart)
    const onSync = (state) => {
      Y.applyUpdate(ydoc, new Uint8Array(state), REMOTE);
      socket.emit(ACTIONS.YJS_UPDATE, { roomId, update: Y.encodeStateAsUpdate(ydoc) });
    };

    // Edits from other users
    const onRemoteUpdate = (update) => {
      Y.applyUpdate(ydoc, new Uint8Array(update), REMOTE);
    };

    // ---- Cursors (awareness) ----

    const sendMyAwareness = () => {
      socket.emit(ACTIONS.AWARENESS_UPDATE, {
        roomId,
        update: encodeAwarenessUpdate(awareness, [ydoc.clientID]),
      });
    };

    // Our cursor moved (or name changed) -> tell the others
    const onLocalAwareness = ({ added, updated, removed }) => {
      const changed = added.concat(updated, removed);
      if (changed.includes(ydoc.clientID)) {
        sendMyAwareness();
      }
    };
    awareness.on('update', onLocalAwareness);

    // Another user's cursor moved
    const onRemoteAwareness = (update) => {
      applyAwarenessUpdate(awareness, new Uint8Array(update), REMOTE);
    };

    // Someone joined: store our socket id (so others can remove our cursor when
    // we leave) and send our cursor, so the new user can see it straight away
    const onJoined = ({ socketId }) => {
      if (socketId === socket.id) {
        awareness.setLocalStateField('user', { ...user, socketId: socket.id });
      } else {
        sendMyAwareness();
      }
    };

    // Someone left: remove their cursor immediately
    const onDisconnected = ({ socketId }) => {
      const leftIds = [];
      awareness.getStates().forEach((state, clientId) => {
        if (state.user?.socketId === socketId) leftIds.push(clientId);
      });
      if (leftIds.length) removeAwarenessStates(awareness, leftIds, REMOTE);
    };

    socket.on(ACTIONS.YJS_SYNC, onSync);
    socket.on(ACTIONS.YJS_UPDATE, onRemoteUpdate);
    socket.on(ACTIONS.AWARENESS_UPDATE, onRemoteAwareness);
    socket.on(ACTIONS.JOINED, onJoined);
    socket.on(ACTIONS.DISCONNECTED, onDisconnected);

    return () => {
      socket.off(ACTIONS.YJS_SYNC, onSync);
      socket.off(ACTIONS.YJS_UPDATE, onRemoteUpdate);
      socket.off(ACTIONS.AWARENESS_UPDATE, onRemoteAwareness);
      socket.off(ACTIONS.JOINED, onJoined);
      socket.off(ACTIONS.DISCONNECTED, onDisconnected);
      // Tell the others our cursor is gone, then clean up
      removeAwarenessStates(awareness, [ydoc.clientID], 'local');
      awareness.off('update', onLocalAwareness);
      awareness.destroy();
      ydoc.off('update', onLocalUpdate);
      settings.unobserve(applyLanguage);
      settingsRef.current = null;
      binding.destroy();
      ydoc.destroy();
    };
  }, [socket, roomId, username]);

  return <textarea ref={textareaRef} />;
});

export default Editor;