import React, { useState, useRef, useEffect } from 'react';
import toast from 'react-hot-toast';
import Client from '../components/Client';
import Editor from '../components/Editor';
import LanguageSelector from '../components/LanguageSelector';
import ACTIONS from '../Actions';
import { initSocket } from '../socket';
import { loadUsername } from '../session';
import { DEFAULT_LANGUAGE } from '../languages';
import { useLocation, useNavigate, Navigate, useParams } from 'react-router-dom';

export const EditorPage = () => {
  const codeRef = useRef(null);
  const editorApi = useRef(null); // lets us call editorApi.current.setLanguage(...)
  const location = useLocation();
  const { roomId } = useParams();
  const reactNavigator = useNavigate();
  // Username comes from the Home page, or (after a refresh) from this tab's storage
  const username = location.state?.username || loadUsername();

  const [clients, setClients] = useState([]);
  const [language, setLanguage] = useState(DEFAULT_LANGUAGE);
  // The socket is kept in state (not only a ref) so that components using it,
  // like <Editor>, re-render and attach their listeners once it exists.
  const [socket, setSocket] = useState(null);

  // 1. Create the socket and register the room event listeners
  useEffect(() => {
    if (!username) return; // no username -> we redirect to Home below

    let cancelled = false;
    let s = null;

    const init = async () => {
      s = await initSocket();
      if (cancelled) {
        s.disconnect();
        return;
      }

      const handleErrors = (err) => {
        console.log('socket error', err);
        toast.error('Socket connection failed, try again later.');
        reactNavigator('/');
      };
      s.on('connect_error', handleErrors);
      s.on('connect_failed', handleErrors);

      // Someone (maybe us) joined the room
      s.on(ACTIONS.JOINED, ({ clients, username: joinedName, socketId }) => {
        if (socketId !== s.id) {
          toast.success(`${joinedName} joined the room.`);
        }
        setClients(clients);
        // No need to send code to the new user any more:
        // the server sends them the room's document (see Editor.js)
      });

      // Someone left the room
      s.on(ACTIONS.DISCONNECTED, ({ socketId, username: leftName }) => {
        toast.success(`${leftName} left the room.`);
        setClients((prev) => prev.filter((c) => c.socketId !== socketId));
      });

      setSocket(s);
    };

    init();

    return () => {
      cancelled = true;
      if (s) {
        s.off(); // remove all listeners
        s.disconnect();
      }
      setSocket(null);
    };
  }, [roomId, username, reactNavigator]);

  // 2. Join the room once the socket exists (and again after a reconnect).
  //    React runs the child's effects first, so <Editor> is already listening
  //    for the document by the time we send JOIN — the sync can't be missed.
  useEffect(() => {
    if (!socket) return;

    const join = () => socket.emit(ACTIONS.JOIN, { roomId, username });
    socket.on('connect', join);
    if (socket.connected) join();

    return () => {
      socket.off('connect', join);
    };
  }, [socket, roomId, username]);

  async function copyRoomId() {
    try {
      await navigator.clipboard.writeText(roomId);
      toast.success('Room ID has been copied to your clipboard');
    } catch (err) {
      toast.error('Could not copy the Room ID');
    }
  }

  function leaveRoom() {
    reactNavigator('/');
  }

  // Opened an invite link without a name: go to Home with the room ID filled in
  if (!username) {
    return <Navigate to="/" state={{ roomId }} replace />;
  }

  return (
    <div className="mainWrap">
      <div className="aside">
        <div className="asideInner">
          <div className="logo">
            <img className="logoImage" src="/code-sync.png" alt="logo" />
          </div>
          <h3>Connected</h3>
          <div className="clientsList">
            {clients.map((client) => (
              <Client key={client.socketId} username={client.username} />
            ))}
          </div>
        </div>
        <LanguageSelector
          value={language}
          onChange={(languageId) => editorApi.current?.setLanguage(languageId)}
        />
        <button className="btn copyBtn" onClick={copyRoomId}>
          Copy ROOM ID
        </button>
        <button className="btn leaveBtn" onClick={leaveRoom}>
          Leave
        </button>
      </div>
      <div className="editorWrap">
        <Editor
          ref={editorApi}
          socket={socket}
          roomId={roomId}
          username={username}
          onCodeChange={(code) => {
            codeRef.current = code;
          }}
          onLanguageChange={setLanguage}
        />
      </div>
    </div>
  );
};

export default EditorPage;