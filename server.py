import os
import json
import re
import time
from http.server import SimpleHTTPRequestHandler, HTTPServer

PORT = int(os.environ.get('PORT', 3000))

def clean_unused_uploads():
    config_path = os.path.join(os.getcwd(), 'profile_config.json')
    if not os.path.exists(config_path):
        return
        
    try:
        with open(config_path, 'r', encoding='utf-8') as f:
            config = json.loads(f.read())
    except Exception as e:
        print(f"[Error] Failed to read config for cleanup: {e}")
        return

    # Trích xuất tất cả các tệp tin upload đang được sử dụng
    used_paths = set()
    def add_path(val):
        if isinstance(val, str) and val.startswith('./assets/uploads/'):
            # Chuẩn hóa đường dẫn để so sánh chéo hệ điều hành
            used_paths.add(os.path.normpath(val.lstrip('./')))

    if isinstance(config, dict):
        add_path(config.get('avatar_url'))
        add_path(config.get('lockscreen_logo'))
        add_path(config.get('pc_video'))
        add_path(config.get('mobile_video'))
        
        for pay in config.get('payments', []):
            if isinstance(pay, dict):
                add_path(pay.get('bank_icon'))
                
        for pic in config.get('pictures', []):
            add_path(pic)
            
        for song in config.get('musics', []):
            if isinstance(song, dict):
                add_path(song.get('url'))

    uploads_root = os.path.join(os.getcwd(), 'assets', 'uploads')
    if not os.path.exists(uploads_root):
        return

    deleted_count = 0
    # Duyệt đệ quy thư mục upload để tìm tệp tin mồ côi
    for root, dirs, files in os.walk(uploads_root):
        for file in files:
            filepath = os.path.join(root, file)
            rel_path = os.path.relpath(filepath, os.getcwd())
            normalized_rel = os.path.normpath(rel_path)

            if normalized_rel not in used_paths:
                try:
                    os.remove(filepath)
                    deleted_count += 1
                    print(f"[Cleanup] Deleted unused file: {normalized_rel}")
                except Exception as e:
                    print(f"[Error] Failed to delete file {filepath}: {e}")

    if deleted_count > 0:
        print(f"[Cleanup] Done deleting {deleted_count} unused files.")

class ProfileAdminHandler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        # Ngăn chặn truy cập thư mục bên ngoài không gian làm việc
        normalized_path = super().translate_path(path)
        return normalized_path

    def do_GET(self):
        # Chuyển hướng /admin hoặc /admin/ sang admin.html
        if self.path == '/admin' or self.path == '/admin/':
            self.send_response(302)
            self.send_header('Location', '/admin.html')
            self.end_headers()
            return
            
        if self.path == '/api/config':
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            # Vô hiệu hóa bộ đệm ẩn (caching) để cập nhật dữ liệu tức thì
            self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
            self.end_headers()
            
            config_path = os.path.join(os.getcwd(), 'profile_config.json')
            if os.path.exists(config_path):
                with open(config_path, 'r', encoding='utf-8') as f:
                    self.wfile.write(f.read().encode('utf-8'))
            else:
                self.wfile.write(b'{}')
            return
            
        if self.path == '/api/resources':
            auth = self.headers.get('Authorization', '')
            if auth != 'Bearer admin':
                self.send_response(401)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"error": "Mật khẩu không chính xác!"}).encode('utf-8'))
                return
                
            uploads_root = os.path.join(os.getcwd(), 'assets', 'uploads')
            resources = []
            if os.path.exists(uploads_root):
                for root, dirs, files in os.walk(uploads_root):
                    for file in files:
                        if file.startswith('.'):
                            continue
                        filepath = os.path.join(root, file)
                        rel_path = os.path.relpath(filepath, os.getcwd())
                        url_path = "./" + rel_path.replace(os.sep, '/')
                        
                        _, ext = os.path.splitext(file)
                        ext_lower = ext.lower()
                        if ext_lower in ['.mp3', '.wav', '.ogg', '.m4a', '.flac']:
                            ftype = 'audio'
                        elif ext_lower in ['.mp4', '.webm', '.avi', '.mov', '.mkv']:
                            ftype = 'video'
                        elif ext_lower in ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.ico']:
                            ftype = 'image'
                        else:
                            ftype = 'other'
                            
                        try:
                            fsize = os.path.getsize(filepath)
                        except Exception:
                            fsize = 0
                            
                        try:
                            mtime = os.path.getmtime(filepath)
                        except Exception:
                            mtime = 0
                            
                        resources.append({
                            "name": file,
                            "url": url_path,
                            "type": ftype,
                            "size": fsize,
                            "mtime": mtime
                        })
            # Sắp xếp theo thời gian mtime mới nhất
            resources.sort(key=lambda x: x.get('mtime', 0), reverse=True)
            
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.end_headers()
            self.wfile.write(json.dumps(resources).encode('utf-8'))
            return
        try:
            return super().do_GET()
        except (ConnectionResetError, ConnectionAbortedError, BrokenPipeError):
            pass

    def do_POST(self):
        # Xử lý cập nhật cấu hình JSON
        if self.path == '/api/config':
            try:
                # Kiểm tra xác thực mật khẩu qua Header
                auth = self.headers.get('Authorization', '')
                if auth != 'Bearer admin':
                    self.send_response(401)
                    self.send_header('Content-Type', 'application/json')
                    self.end_headers()
                    self.wfile.write(json.dumps({"error": "Mật khẩu không chính xác!"}).encode('utf-8'))
                    return
                
                content_length = int(self.headers.get('Content-Length', 0))
                post_data = self.rfile.read(content_length)
                
                config_data = json.loads(post_data.decode('utf-8'))
                config_path = os.path.join(os.getcwd(), 'profile_config.json')
                
                with open(config_path, 'w', encoding='utf-8') as f:
                    json.dump(config_data, f, ensure_ascii=False, indent=2)
                
                # Dọn dẹp tệp tin rác mồ côi khỏi thư mục
                clean_unused_uploads()
                    
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"success": True}).encode('utf-8'))
            except Exception as e:
                self.send_response(500)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"error": str(e)}).encode('utf-8'))
            return

        # Xử lý tải lên tệp tin đa phương tiện (Multipart Form Upload)
        elif self.path == '/api/upload':
            try:
                auth = self.headers.get('Authorization', '')
                if auth != 'Bearer admin':
                    self.send_response(401)
                    self.send_header('Content-Type', 'application/json')
                    self.end_headers()
                    self.wfile.write(json.dumps({"error": "Mật khẩu không chính xác!"}).encode('utf-8'))
                    return

                content_type = self.headers.get('Content-Type', '')
                if 'multipart/form-data' not in content_type:
                    self.send_response(400)
                    self.send_header('Content-Type', 'application/json')
                    self.end_headers()
                    self.wfile.write(json.dumps({"error": "Loại nội dung không hợp lệ!"}).encode('utf-8'))
                    return

                boundary_match = re.search(r'boundary=([^;\s]+)', content_type)
                if not boundary_match:
                    self.send_response(400)
                    self.send_header('Content-Type', 'application/json')
                    self.end_headers()
                    self.wfile.write(json.dumps({"error": "Không tìm thấy boundary!"}).encode('utf-8'))
                    return
                
                boundary = boundary_match.group(1).encode()
                content_length = int(self.headers.get('Content-Length', 0))
                
                # Đọc toàn bộ phần thân nhị phân của yêu cầu tải lên
                raw_body = self.rfile.read(content_length)
                boundary_bytes = b'--' + boundary
                parts = raw_body.split(boundary_bytes)
                
                uploaded_files = []
                
                for part in parts:
                    if not part or part == b'--\r\n' or part == b'\r\n' or part == b'--':
                        continue
                    
                    if b'\r\n\r\n' not in part:
                        continue
                    headers_part, body_part = part.split(b'\r\n\r\n', 1)
                    
                    headers_text = headers_part.decode('utf-8', errors='ignore')
                    
                    # Tìm filename và name của trường tải lên
                    match = re.search(r'name="([^"]+)";\s*filename="([^"]+)"', headers_text)
                    if match:
                        field_name = match.group(1)
                        original_filename = match.group(2)
                        
                        # Cắt bỏ phần CRLF cuối của phần thân tệp tin nhị phân
                        if body_part.endswith(b'\r\n'):
                            body_part = body_part[:-2]
                            
                        if not original_filename:
                            continue
                            
                        # Tạo tên tệp tin an toàn kèm dấu thời gian để tránh trùng lặp
                        _, ext = os.path.splitext(original_filename)
                        timestamp = int(time.time() * 1000)
                        clean_original = re.sub(r'[^a-zA-Z0-9_-]', '', os.path.splitext(original_filename)[0])
                        safe_filename = f"{field_name}_{timestamp}_{clean_original}{ext}"
                        
                        # Phân loại thư mục con dựa trên phần mở rộng tệp tin
                        ext_lower = ext.lower()
                        if ext_lower in ['.mp3', '.wav', '.ogg', '.m4a', '.flac']:
                            subfolder = 'audio'
                        elif ext_lower in ['.mp4', '.webm', '.avi', '.mov', '.mkv']:
                            subfolder = 'video'
                        elif ext_lower in ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.ico']:
                            subfolder = 'image'
                        else:
                            subfolder = 'other'
                        
                        # Tạo thư mục lưu trữ assets/uploads/{subfolder} nếu chưa tồn tại
                        upload_dir = os.path.join(os.getcwd(), 'assets', 'uploads', subfolder)
                        os.makedirs(upload_dir, exist_ok=True)
                        
                        filepath = os.path.join(upload_dir, safe_filename)
                        with open(filepath, 'wb') as f:
                            f.write(body_part)
                            
                        uploaded_files.append({
                            "fieldname": field_name,
                            "original_name": original_filename,
                            "url": f"./assets/uploads/{subfolder}/{safe_filename}"
                        })
                
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"success": True, "files": uploaded_files}).encode('utf-8'))
            except Exception as e:
                self.send_response(500)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"error": str(e)}).encode('utf-8'))
            return
            
        self.send_response(404)
        self.end_headers()

    def do_DELETE(self):
        if self.path.startswith('/api/resources'):
            auth = self.headers.get('Authorization', '')
            if auth != 'Bearer admin':
                self.send_response(401)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"error": "Mật khẩu không chính xác!"}).encode('utf-8'))
                return

            from urllib.parse import urlparse, parse_qs
            parsed_url = urlparse(self.path)
            query_params = parse_qs(parsed_url.query)
            target_urls = query_params.get('url', [])
            
            if not target_urls:
                self.send_response(400)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"error": "Thiếu tham số url!"}).encode('utf-8'))
                return
                
            target_url = target_urls[0]
            
            # Bảo mật: Chỉ cho phép xóa tệp trong assets/uploads/ và tránh path traversal
            if not target_url.startswith('./assets/uploads/') or '..' in target_url:
                self.send_response(400)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"error": "Đường dẫn tệp không hợp lệ!"}).encode('utf-8'))
                return
                
            rel_path = target_url.lstrip('./').replace('/', os.sep)
            full_path = os.path.join(os.getcwd(), rel_path)
            
            deleted = False
            if os.path.exists(full_path):
                try:
                    os.remove(full_path)
                    deleted = True
                    print(f"[Cleanup] Deleted file via API: {target_url}")
                except Exception as e:
                    self.send_response(500)
                    self.send_header('Content-Type', 'application/json')
                    self.end_headers()
                    self.wfile.write(json.dumps({"error": f"Không thể xóa tệp: {str(e)}"}).encode('utf-8'))
                    return
            
            # Cập nhật và xóa tham chiếu trong profile_config.json
            config_path = os.path.join(os.getcwd(), 'profile_config.json')
            config_modified = False
            if os.path.exists(config_path):
                try:
                    with open(config_path, 'r', encoding='utf-8') as f:
                        config = json.loads(f.read())
                        
                    if config.get('avatar_url') == target_url:
                        config['avatar_url'] = ""
                        config_modified = True
                        
                    if config.get('lockscreen_logo') == target_url:
                        config['lockscreen_logo'] = ""
                        config_modified = True
                        
                    if config.get('pc_video') == target_url:
                        config['pc_video'] = ""
                        config_modified = True
                        
                    if config.get('mobile_video') == target_url:
                        config['mobile_video'] = ""
                        config_modified = True
                        
                    payments = config.get('payments', [])
                    if isinstance(payments, list):
                        for pay in payments:
                            if isinstance(pay, dict) and pay.get('bank_icon') == target_url:
                                pay['bank_icon'] = "./assets/img/icon/acb.png"
                                config_modified = True
                                
                    pictures = config.get('pictures', [])
                    if isinstance(pictures, list) and target_url in pictures:
                        pictures.remove(target_url)
                        config_modified = True
                        
                    musics = config.get('musics', [])
                    if isinstance(musics, list):
                        new_musics = []
                        for song in musics:
                            if isinstance(song, dict):
                                if song.get('url') == target_url:
                                    config_modified = True
                                    continue
                                new_musics.append(song)
                        config['musics'] = new_musics
                        
                    if config_modified:
                        with open(config_path, 'w', encoding='utf-8') as f:
                            json.dump(config, f, ensure_ascii=False, indent=2)
                        print(f"[Cleanup] Cleared references in config for: {target_url}")
                except Exception as e:
                    print(f"[Error] Failed to clean config references: {e}")
            
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({"success": True, "deleted": deleted, "config_updated": config_modified}).encode('utf-8'))
            return
            
        self.send_response(404)
        self.end_headers()

class SilentHTTPServer(HTTPServer):
    def handle_error(self, request, client_address):
        # Tắt các thông báo lỗi socket ConnectionResetError / ConnectionAbortedError của Windows
        import sys
        exc_type, exc_val, exc_tb = sys.exc_info()
        if exc_type in (ConnectionResetError, ConnectionAbortedError, BrokenPipeError):
            # Chỉ ghi nhận lỗi một cách ngắn gọn thay vì in toàn bộ traceback gây lo lắng cho người dùng
            print(f"[Socket] Connection closed/reset by client {client_address}")
        else:
            super().handle_error(request, client_address)

def run(server_class=SilentHTTPServer, handler_class=ProfileAdminHandler):
    server_address = ('', PORT)
    httpd = server_class(server_address, handler_class)
    print(f"=== May chu Profile dang khoi dong tai: http://localhost:{PORT} ===")
    print(f"-> Giao dien chinh: http://localhost:{PORT}")
    print(f"-> Giao dien quan tri Admin: http://localhost:{PORT}/admin")
    print("Nhan Ctrl+C de dung may chu.")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nDang dung may chu...")
        httpd.server_close()
        print("May chu da dung.")

if __name__ == '__main__':
    clean_unused_uploads()
    run()
