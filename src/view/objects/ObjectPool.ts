export interface PoolItem<T> {
  item: T;
  active: boolean;
}

export class ObjectPool<T> {
  private readonly entries: PoolItem<T>[] = [];
  private cursor = 0;

  constructor(size: number, factory: (index: number) => T, reset: (item: T) => void) {
    for (let i = 0; i < size; i++) {
      const item = factory(i);
      reset(item);
      this.entries.push({ item, active: false });
    }
  }

  releaseAll(reset: (item: T) => void): void {
    for (const entry of this.entries) {
      if (entry.active) {
        entry.active = false;
        reset(entry.item);
      }
    }
    this.cursor = 0;
  }

  acquire(): T | null {
    while (this.cursor < this.entries.length) {
      const entry = this.entries[this.cursor];
      this.cursor += 1;
      if (entry) {
        entry.active = true;
        return entry.item;
      }
    }
    return null;
  }

  getActiveCount(): number {
    return this.cursor;
  }
}
