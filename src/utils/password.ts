import bcrypt from "bcrypt"
import { promisify } from "util";

const hashPassword = async (password: string) => {
    const salt = await bcrypt.genSalt(10);
    let hasedPassword = await bcrypt.hash(password, salt);
    return hasedPassword;
}

const compareAsync = promisify(bcrypt.compare);
const comparePassword = async (plain: string, hashed: string): Promise<boolean> => {
  try {
    const isMatch = await compareAsync(plain, hashed);
    return isMatch;
  } catch (error) {
    throw error;
  }
};

export { comparePassword, hashPassword };
