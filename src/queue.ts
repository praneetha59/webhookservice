export interface Job {
  eventId: number;
  endpointId: number;
}

class InMemoryQueue {
  private queue: Job[] = [];
  private handlers: ((job: Job) => Promise<void>)[] = [];

  push(job: Job) {
    this.queue.push(job);
    this.process();
  }

  processHandler(handler: (job: Job) => Promise<void>) {
    this.handlers.push(handler);
    this.process();
  }

  private async process() {
    if (this.queue.length === 0 || this.handlers.length === 0) return;

    const job = this.queue.shift();
    if (job) {
      for (const handler of this.handlers) {
        // Run handler in background without blocking the loop
        handler(job).catch(err => console.error('Job handler error:', err));
      }
      this.process();
    }
  }
}

export const deliveryQueue = new InMemoryQueue();
