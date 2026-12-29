import { shareImage, size } from "@/lib/share-image";
export { size };
export const contentType = "image/png";
export const alt = "The Index of Unusual Habits: You are probably not the only person who does that.";
export default function Image() {
  return shareImage({ number: "", title: "You are probably not the only person who does that.", footer: "A collective study of everyday human behaviour." });
}
