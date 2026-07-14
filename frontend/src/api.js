import axios from "axios";

const api = axios.create({
  baseURL: "/api",
});

export const uploadMeeting = (file, onUploadProgress) => {
  const formData = new FormData();
  formData.append("file", file);
  return api.post("/meetings", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress,
  });
};

export const listMeetings = () => api.get("/meetings");

export const getMeeting = (id) => api.get(`/meetings/${id}`);

export const deleteMeeting = (id) => api.delete(`/meetings/${id}`);

export default api;
