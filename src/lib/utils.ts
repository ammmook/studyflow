import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

/** id ที่เบราว์เซอร์ออกเอง ฐานข้อมูลใช้ค่าเดียวกัน จึงอ้างถึงกันได้ก่อนบันทึกเสร็จ */
export const newId = () => crypto.randomUUID();
