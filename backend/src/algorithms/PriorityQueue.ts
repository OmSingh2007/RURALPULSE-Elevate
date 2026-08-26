/**
 * Binary Min-Heap Priority Queue implementation.
 *
 * Operations:
 * - insert(element, priority): O(log n)
 * - extractMin(): O(log n)
 * - peek(): O(1)
 * - isEmpty(): O(1)
 * - size(): O(1)
 */

export interface PriorityQueueNode<T> {
  element: T;
  priority: number;
}

export class PriorityQueue<T> {
  private heap: PriorityQueueNode<T>[] = [];

  constructor() {}

  /**
   * Returns the number of elements in the priority queue. Time complexity: O(1)
   */
  public size(): number {
    return this.heap.length;
  }

  /**
   * Checks whether the priority queue is empty. Time complexity: O(1)
   */
  public isEmpty(): boolean {
    return this.heap.length === 0;
  }

  /**
   * Returns the element with the lowest priority value without removing it. Time complexity: O(1)
   */
  public peek(): PriorityQueueNode<T> | undefined {
    return this.heap[0];
  }

  /**
   * Inserts an element with the given numeric priority into the heap. Time complexity: O(log n)
   */
  public insert(element: T, priority: number): void {
    const node: PriorityQueueNode<T> = { element, priority };
    this.heap.push(node);
    this.heapifyUp(this.heap.length - 1);
  }

  /**
   * Alias for insert.
   */
  public enqueue(element: T, priority: number): void {
    this.insert(element, priority);
  }

  /**
   * Removes and returns the element with the minimum priority value. Time complexity: O(log n)
   */
  public extractMin(): PriorityQueueNode<T> | undefined {
    if (this.isEmpty()) return undefined;

    const min = this.heap[0];
    const last = this.heap.pop()!;

    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.heapifyDown(0);
    }

    return min;
  }

  /**
   * Alias for extractMin.
   */
  public dequeue(): PriorityQueueNode<T> | undefined {
    return this.extractMin();
  }

  /**
   * Clears the priority queue.
   */
  public clear(): void {
    this.heap = [];
  }

  private parent(index: number): number {
    return Math.floor((index - 1) / 2);
  }

  private leftChild(index: number): number {
    return 2 * index + 1;
  }

  private rightChild(index: number): number {
    return 2 * index + 2;
  }

  private swap(i: number, j: number): void {
    const temp = this.heap[i];
    this.heap[i] = this.heap[j];
    this.heap[j] = temp;
  }

  private heapifyUp(index: number): void {
    let current = index;
    while (current > 0) {
      const p = this.parent(current);
      if (this.heap[current].priority < this.heap[p].priority) {
        this.swap(current, p);
        current = p;
      } else {
        break;
      }
    }
  }

  private heapifyDown(index: number): void {
    let smallest = index;
    const left = this.leftChild(index);
    const right = this.rightChild(index);
    const n = this.heap.length;

    if (left < n && this.heap[left].priority < this.heap[smallest].priority) {
      smallest = left;
    }

    if (right < n && this.heap[right].priority < this.heap[smallest].priority) {
      smallest = right;
    }

    if (smallest !== index) {
      this.swap(index, smallest);
      this.heapifyDown(smallest);
    }
  }
}
