import React, { useState } from 'react';

const FolderMerger = () => {
  const [folder1Files, setFolder1Files] = useState([]);
  const [dataFiles, setDataFiles] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [logs, setLogs] = useState([]);

  // --- Hàm hỗ trợ ghi file vào cấu trúc thư mục sâu ---
  // directoryHandle: Handle của thư mục gốc đang xét
  // path: Đường dẫn tương đối (ví dụ: "css/style.css" hoặc "data_A/img.png")
  // file: File blob dữ liệu
  const saveFileToFolder = async (directoryHandle, path, file) => {
    const parts = path.split('/');
    const fileName = parts.pop(); // Lấy tên file cuối cùng
    let currentDirHandle = directoryHandle;

    // Duyệt qua các folder cha trong đường dẫn và tạo nếu chưa có
    for (const folderName of parts) {
      currentDirHandle = await currentDirHandle.getDirectoryHandle(folderName, { create: true });
    }

    // Tạo file và ghi dữ liệu
    const fileHandle = await currentDirHandle.getFileHandle(fileName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(file);
    await writable.close();
  };

  // --- Xử lý sự kiện Input ---
  const handleFolder1Change = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      setFolder1Files(files);
      addLog(`✅ Đã nhận Folder 1: ${files.length} files.`);
    }
  };

  const handleDataFoldersChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      setDataFiles(files);
      addLog(`✅ Đã nhận Folder Data: ${files.length} files.`);
    }
  };

  const addLog = (message) => {
    setLogs((prev) => [...prev, message]);
  };

  // --- LOGIC CHÍNH ---
  const processAndSaveToDisk = async () => {
    // Kiểm tra trình duyệt hỗ trợ
    if (!('showDirectoryPicker' in window)) {
      alert("Trình duyệt của bạn không hỗ trợ tạo Folder trực tiếp. Vui lòng dùng Chrome hoặc Edge trên máy tính.");
      return;
    }

    if (folder1Files.length === 0 || dataFiles.length === 0) {
      alert("Vui lòng chọn đủ cả Folder 1 và Folder Data!");
      return;
    }

    setIsProcessing(true);
    setLogs([]);
    addLog("⏳ Đang chuẩn bị dữ liệu...");

    try {
      // 1. Nhóm các file data theo tên folder (data_X)
      const dataGroups = {}; 
      
      dataFiles.forEach(file => {
        const pathParts = file.webkitRelativePath.split('/');
        const dataFolderName = pathParts.find(part => part.startsWith('data_'));

        if (dataFolderName) {
          if (!dataGroups[dataFolderName]) {
            dataGroups[dataFolderName] = [];
          }
          dataGroups[dataFolderName].push(file);
        }
      });

      const dataFolderNames = Object.keys(dataGroups);
      if (dataFolderNames.length === 0) {
        addLog("❌ Không tìm thấy folder data nào hợp lệ.");
        setIsProcessing(false);
        return;
      }
      addLog(`🔍 Tìm thấy ${dataFolderNames.length} nhóm data. Đang chờ bạn chọn nơi lưu...`);

      // 2. Yêu cầu người dùng chọn thư mục Output trên máy
      const outputRootHandle = await window.showDirectoryPicker();
      addLog("📂 Đã chọn thư mục đích. Bắt đầu ghi dữ liệu (Vui lòng không đóng tab)...");

      // 3. Duyệt từng nhóm data để tạo Folder Sản Phẩm
      for (const dataName of dataFolderNames) {
        const suffix = dataName.replace("data_", ""); 
        const productFolderName = `tochu${suffix}`;

        addLog(`⚙️ Đang tạo folder: ${productFolderName}...`);

        // Tạo folder sản phẩm mới (tochuA, tochuB...) trong thư mục đích
        const productDirHandle = await outputRootHandle.getDirectoryHandle(productFolderName, { create: true });

        // A. Copy nội dung Folder 1 vào Folder Sản Phẩm
        for (const file of folder1Files) {
          // Bỏ phần tên folder gốc, lấy đường dẫn tương đối bên trong
          // Vd: "Template/css/style.css" -> "css/style.css"
          const relativePath = file.webkitRelativePath.split('/').slice(1).join('/');
          if (relativePath) {
            await saveFileToFolder(productDirHandle, relativePath, file);
          }
        }

        // B. Copy nội dung Folder Data vào Folder Sản Phẩm
        // Vd: Chúng ta muốn giữ nguyên folder "data_A" bên trong "tochuA"
        const currentDataFiles = dataGroups[dataName];
        for (const file of currentDataFiles) {
          const pathParts = file.webkitRelativePath.split('/');
          const dataIndex = pathParts.indexOf(dataName);
          // Lấy từ dataName trở đi. Vd: "data_A/img/1.png"
          const relativePath = "assets/" + pathParts.slice(dataIndex).join('/');
          
          await saveFileToFolder(productDirHandle, relativePath, file);
        }

        addLog(`✅ Hoàn thành: ${productFolderName}`);
      }

      addLog("🎉 TẤT CẢ ĐÃ HOÀN TẤT! Hãy kiểm tra thư mục của bạn.");

    } catch (error) {
      console.error(error);
      if (error.name === 'AbortError') {
        addLog("⚠️ Bạn đã hủy chọn thư mục lưu.");
      } else {
        addLog(`❌ Lỗi: ${error.message}`);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  // Styles
  const containerStyle = { padding: '20px', fontFamily: 'Arial, sans-serif', maxWidth: '600px', margin: '0 auto', backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 2px 10px rgba(0,0,0,0.1)' };
  const sectionStyle = { marginBottom: '20px', padding: '15px', border: '1px solid #e0e0e0', borderRadius: '8px', backgroundColor: '#fafafa' };
  const buttonStyle = { padding: '15px 30px', fontSize: '16px', backgroundColor: isProcessing ? '#ccc' : '#28a745', color: 'white', border: 'none', borderRadius: '5px', cursor: isProcessing ? 'not-allowed' : 'pointer', width: '100%', transition: 'background 0.3s' };

  return (
    <div style={containerStyle}>
      <h2 style={{textAlign: 'center', color: '#333'}}>🛠️ Tool Gộp Folder (Xuất File Thực)</h2>
      
      <div style={sectionStyle}>
        <h3>📂 1. Chọn Folder Gốc (Folder 1)</h3>
        <input type="file" webkitdirectory="" directory="" multiple onChange={handleFolder1Change} style={{width: '100%'}} />
      </div>

      <div style={sectionStyle}>
        <h3>🗂️ 2. Chọn Folder Chứa Data</h3>
        <small style={{color: '#d9534f', display:'block', marginBottom:'5px'}}>*Chọn folder mẹ chứa các folder "data_..."</small>
        <input type="file" webkitdirectory="" directory="" multiple onChange={handleDataFoldersChange} style={{width: '100%'}} />
      </div>

      <button onClick={processAndSaveToDisk} disabled={isProcessing} style={buttonStyle}>
        {isProcessing ? '⏳ Đang ghi dữ liệu vào ổ cứng...' : '💾 Chọn nơi lưu & Bắt đầu'}
      </button>

      <div style={{ marginTop: '20px', background: '#222', color: '#0f0', padding: '15px', borderRadius: '5px', minHeight: '150px', maxHeight: '300px', overflowY: 'auto', fontFamily: 'monospace' }}>
        <div style={{borderBottom: '1px solid #444', marginBottom: '5px', paddingBottom: '5px'}}>CONSOLE LOG:</div>
        {logs.map((log, index) => (
            <div key={index} style={{ marginBottom: '5px' }}>{log}</div>
        ))}
      </div>
    </div>
  );
};

export default FolderMerger;