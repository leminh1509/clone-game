import React from 'react';
import FolderMerger from './FolderMerger'; // Import component đã tạo ở trên

function App() {
  return (
    <div className="App" style={{ backgroundColor: '#f0f2f5', minHeight: '100vh', padding: '40px 0' }}>
      {/* Gọi Component Tool ra sử dụng */}
      <FolderMerger />
    </div>
  );
}

export default App;