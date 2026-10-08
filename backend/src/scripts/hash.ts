// scripts/hash.ts  ->  npx tsx scripts/hash.ts "PasswordBaruYangKuat"
import { hashPassword } from '../lib/authUtils';
console.log(hashPassword(process.argv[2]));