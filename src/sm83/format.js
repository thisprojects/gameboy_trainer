// Formats a number as hexadecimal for messages: hex(255) is "0xFF", hex(5, 4) is "0x0005", hex(10, 2, '$') is "$0A".
export const hex = (n, width = 2, prefix = '0x') => prefix + n.toString(16).toUpperCase().padStart(width, '0')
