import { Transform, type TransformCallback } from 'node:stream';

export class GemBin32Net extends Transform {
  private buffer: Buffer;
  private offset: number;
  private start: boolean;
  private readonly delimiter: Buffer;
  private readonly packet_length: number;

  constructor() {
    super();

    this.delimiter = Buffer.from([0xfe, 0xff, 0x07]);
    this.packet_length = 429;

    this.buffer = Buffer.alloc(this.packet_length);
    this.offset = 0;
    this.start = false;
  }

  _transform(chunk: Buffer, _encoding: BufferEncoding, cb: TransformCallback) {
    for (let ndx = 0; ndx < chunk.length; ndx++) {
      const byte = chunk[ndx] as number;
      if (this.start) {
        this.buffer[this.offset++] = byte;
        if (this.offset === this.packet_length) {
          this.push(Buffer.from(this.buffer));
          this.offset = 0;
          this.start = false;
        }
      } else {
        this.buffer[this.offset++] = byte;
        if (this.offset === this.delimiter.length) {
          if (
            this.buffer
              .subarray(0, this.delimiter.length)
              .equals(this.delimiter)
          ) {
            this.start = true;
          } else {
            // Shift delimiter window left by one byte
            this.buffer[0] = this.buffer[1] as number;
            this.buffer[1] = this.buffer[2] as number;
            this.offset = this.delimiter.length - 1;
          }
        }
      }
    }

    cb();
  }

  _flush(cb: TransformCallback) {
    if (this.offset > 0) {
      this.push(Buffer.from(this.buffer.subarray(0, this.offset)));
    }
    this.offset = 0;
    cb();
  }
}
