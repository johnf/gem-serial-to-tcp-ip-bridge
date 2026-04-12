import { Transform, type TransformCallback } from 'node:stream';

const areArraysEqual = (a: number[], b: number[]) => {
  if (a.length !== b.length) {
    return false;
  }

  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }

  return true;
};

export class GemBin32Net extends Transform {
  buffer: Buffer;
  start: boolean;
  delimiter: number[];
  packet_length: number;
  constructor() {
    super();

    this.delimiter = [0xfe, 0xff, 0x07];
    this.packet_length = 429;

    this.buffer = Buffer.alloc(0);
    this.start = false;
  }

  _transform(chunk: Buffer, _encoding: BufferEncoding, cb: TransformCallback) {
    for (let ndx = 0; ndx < chunk.length; ndx++) {
      const byte = chunk[ndx] as number;
      if (this.start === true) {
        this.buffer = Buffer.concat([this.buffer, Buffer.from([byte])]);
        if (this.buffer.length === this.packet_length) {
          this.push(this.buffer);
          this.buffer = Buffer.alloc(0);
          this.start = false;
        }
      } else {
        this.buffer = Buffer.concat([this.buffer, Buffer.from([byte])]);
        if (this.buffer.length === this.delimiter.length) {
          if (areArraysEqual(this.delimiter, [...this.buffer])) {
            this.start = true;
          } else {
            this.buffer = Buffer.from(
              this.buffer.subarray(1, this.buffer.length),
            );
          }
        }
      }
    }

    cb();
  }

  _flush(cb: TransformCallback) {
    this.push(this.buffer);
    this.buffer = Buffer.alloc(0);
    cb();
  }
}
