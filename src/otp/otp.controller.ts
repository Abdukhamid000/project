import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { OtpSendDto, type OtpSendDtoType } from './dto/otp-send.dto.js';
import { OtpVerifyDto, type OtpVerifyDtoType } from './dto/otp-verify.dto.js';
import { OtpService } from './otp.service.js';

@Controller('otp')
export class OtpController {
  constructor(private readonly otpService: OtpService) {}

  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('/send')
  async sendOtp(@Body({ schema: OtpSendDto }) { phone }: OtpSendDtoType) {
    return this.otpService.requestCode(phone);
  }

  @HttpCode(HttpStatus.OK)
  @Post('/verify')
  async verifyOtp(
    @Body({ schema: OtpVerifyDto }) { phone, code }: OtpVerifyDtoType,
  ) {
    return this.otpService.verifyOtp(phone, code);
  }
}
