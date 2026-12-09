import React from 'react';
import Avatar from 'react-avatar';
import { getUserColor } from '../userColor';

export const Client = ({ username }) => {
  return (
    <div className="client">
      {/* Same colour as this user's cursor in the editor */}
      <Avatar name={username} size={50} round="14px" color={getUserColor(username)} />
      <span className="userName">{username}</span>
    </div>
  );
};

export default Client;