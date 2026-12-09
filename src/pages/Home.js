import React, { useState } from 'react';
import { v4 as uuidV4 } from 'uuid';
import toast from 'react-hot-toast';
import { useNavigate, useLocation } from 'react-router-dom';
import { saveUsername, loadUsername } from '../session';

export const Home = () => {
  const navigate = useNavigate();
  const location = useLocation();
  // If we were sent here from an invite link, the room ID is already filled in
  const [roomId, setRoomId] = useState(location.state?.roomId || '');
  // Pre-fill the name used last time in this tab
  const [username, setUsername] = useState(loadUsername());

  const createNewRoom = (e) => {
    e.preventDefault();
    const id = uuidV4();
    setRoomId(id);
    toast.success('Created a new room');
  };

  const joinRoom = () => {
    if (!roomId || !username) {
      toast.error('Room Id & username is required');
      return;
    }
    saveUsername(username);
    navigate(`/editor/${roomId}`, {
      state: {
        username,
      },
    });
  };

  const handleInputEnter = (e) => {
    if (e.code === 'Enter') {
      joinRoom();
    }
  };

  return (
    <div className="homePageWrapper">
      <div className="formWrapper">
        <img className="homePageLogo" src="/code-sync.png" alt="code-sync-logo" />
        <h4 className="mainLabel">Paste Invitation ROOM Id</h4>
        <div className="inputGroup">
          <input
            type="text"
            className="inputBox"
            placeholder="ROOM ID"
            onChange={(e) => setRoomId(e.target.value)}
            value={roomId}
            onKeyUp={handleInputEnter}
          />
          <input
            type="text"
            className="inputBox"
            placeholder="Username"
            onChange={(e) => setUsername(e.target.value)}
            value={username}
            onKeyUp={handleInputEnter}
          />
          <button className="btn joinBtn" onClick={joinRoom}>
            Join
          </button>
          <span className="createInfo">
            If you dont have an invite then create &nbsp;
            {/* A button styled like a link (an <a> with an empty href is invalid) */}
            <button
              type="button"
              onClick={createNewRoom}
              className="createNewBtn"
              style={{
                background: 'none',
                borderTop: 'none',
                borderLeft: 'none',
                borderRight: 'none',
                padding: 0,
                font: 'inherit',
                cursor: 'pointer',
              }}
            >
              New Room
            </button>
          </span>
        </div>
      </div>
      <footer>
        <h4>
          Built with love by <a href="https://github.com/sumitm2511">sumit</a>
        </h4>
      </footer>
    </div>
  );
};

export default Home;