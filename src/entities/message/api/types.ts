export interface MessageFileDTO {
  id: number;
  user_id: number;
  path: string;
  filename: string;
  content_type: string;
  content_size: number;
  upload_date: string;
}

export interface MessageDTO {
  id: number;
  user_id: number;
  chat_id?: number;
  time: string;
  type: "message" | "file";
  content: string;
  is_read?: boolean;
  file?: MessageFileDTO;
}
