# ============================================================
# SCRIPT CÀI ĐẶT MONGODB CHO BACKEND ĐẶC SẢN BA MIỀN
# Hướng dẫn: Chạy file này dưới PowerShell (Admin)
# ============================================================

# Kiểm tra quyền Admin
if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Warning "Vui lòng chạy PowerShell dưới quyền Administrator (Chạy với quyền quản trị)"
    Write-Host "Cách làm: Nhấn chuột phải vào PowerShell → Chọn 'Run as Administrator'"
    exit 1
}

$msiPath = "C:\Users\lhnhan\Downloads\mongodb.msi"

if (-not (Test-Path $msiPath)) {
    Write-Error "Không tìm thấy file $msiPath"
    Write-Host "Hãy tải MongoDB MSI từ: https://www.mongodb.com/try/download/community"
    Write-Host "Lưu vào: C:\Users\lhnhan\Downloads\mongodb.msi"
    exit 1
}

Write-Host "Đang cài MongoDB..." -ForegroundColor Cyan
Start-Process msiexec.exe -ArgumentList "/i $msiPath /qn INSTALLLOCATION=`"C:\Program Files\MongoDB`" InstallService=1" -Wait

Write-Host "Đang khởi động dịch vụ MongoDB..." -ForegroundColor Cyan
net start MongoDB

Write-Host "================================================" -ForegroundColor Green
Write-Host "HOÀN TẤT! MongoDB đã cài và đang chạy." -ForegroundColor Green
Write-Host "Bây giờ hãy chạy: cd backend && npm run dev" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Green
