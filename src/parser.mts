import { Transform, type TransformCallback } from 'node:stream';

export class GemBin32Net extends Transform {
  private buffer: Buffer;
  private offset: number;
  private start: boolean;
  private readonly delimiter: Buffer;
  private readonly packetLength: number;

  constructor() {
    super();

    this.delimiter = Buffer.from([0xfe, 0xff, 0x07]);
    this.packetLength = 429;

    this.buffer = Buffer.alloc(this.packetLength);
    this.offset = 0;
    this.start = false;
  }

  override _transform(chunk: Buffer, _encoding: BufferEncoding, cb: TransformCallback) {
    for (let ndx = 0; ndx < chunk.length; ndx++) {
      const byte = chunk[ndx] as number;
      if (this.start) {
        this.buffer[this.offset++] = byte;
        if (this.offset === this.packetLength) {
          this.push(Buffer.from(this.buffer));
          this.offset = 0;
          this.start = false;
        }
      } else {
        this.buffer[this.offset++] = byte;
        if (this.offset === this.delimiter.length) {
          if (this.buffer.subarray(0, this.delimiter.length).equals(this.delimiter)) {
            this.start = true;
          } else {
            // Delimiter bytes may overlap; retain the tail in case it starts a valid delimiter
            this.buffer.copyWithin(0, 1, this.delimiter.length);
            this.offset = this.delimiter.length - 1;
          }
        }
      }
    }

    cb();
  }

  override _flush(cb: TransformCallback) {
    if (this.offset > 0) {
      console.warn(`Discarding incomplete packet (${this.offset}/${this.packetLength} bytes)`);
      this.offset = 0;
    }
    cb();
  }
}
