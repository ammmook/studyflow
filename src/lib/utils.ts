import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

let counter = 0;
/** id ชั่วคราวฝั่งเบราว์เซอร์ ฐานข้อมูลจะเป็นผู้ออก id จริงเมื่อเชื่อมต่อแล้ว */
export const newId = () => `new-${Date.now()}-${++counter}`;
