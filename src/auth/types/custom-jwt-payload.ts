import { JWTPayload } from 'jose';

export interface CustomJwtPayload extends JWTPayload {
  phone_number: string;
  name: string;
  picture: string;
}
