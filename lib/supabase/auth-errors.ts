/** Maps Supabase Auth error messages to friendly Vietnamese messages. */
export function mapAuthError(message: string): string {
  const msg = message.toLowerCase();

  if (msg.includes("invalid login credentials")) {
    return "Email hoặc mật khẩu không đúng.";
  }
  if (msg.includes("email not confirmed")) {
    return "Email chưa được xác nhận. Vui lòng kiểm tra hộp thư và bấm vào liên kết xác nhận.";
  }
  if (msg.includes("already registered") || msg.includes("already been registered")) {
    return "Email này đã được đăng ký. Hãy đăng nhập hoặc dùng chức năng quên mật khẩu.";
  }
  if (msg.includes("password should be at least")) {
    return "Mật khẩu quá ngắn, vui lòng dùng ít nhất 8 ký tự.";
  }
  if (msg.includes("weak") || msg.includes("pwned")) {
    return "Mật khẩu quá yếu hoặc đã bị lộ, vui lòng chọn mật khẩu khác.";
  }
  if (msg.includes("email rate limit") || msg.includes("over_email_send_rate_limit")) {
    return "Hệ thống đã gửi quá nhiều email trong thời gian ngắn. Vui lòng thử lại sau khoảng 1 giờ hoặc dùng email đã gửi trước đó.";
  }
  if (msg.includes("rate limit") || msg.includes("too many")) {
    return "Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.";
  }
  if (msg.includes("same password") || msg.includes("different from the old")) {
    return "Mật khẩu mới phải khác mật khẩu cũ.";
  }
  if (msg.includes("unable to validate email") || msg.includes("invalid email")) {
    return "Địa chỉ email không hợp lệ.";
  }
  if (msg.includes("fetch") || msg.includes("network")) {
    return "Lỗi kết nối, vui lòng thử lại sau.";
  }
  return "Có lỗi xảy ra, vui lòng thử lại.";
}
