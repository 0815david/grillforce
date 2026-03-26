/**
 * Minimales Interface für einen Event-Emitter.
 * Abstrahiert Phaser.Events.EventEmitter — macht Systems testbar ohne Phaser-Mock.
 *
 * Bewusst mit `any` für den Callback — Phaser's EventEmitter nutzt any intern.
 * Das erlaubt typisierte Destructuring-Parameter in Callbacks.
 */
export interface IEventEmitter {
	// biome-ignore lint/suspicious/noExplicitAny: Phaser EventEmitter API
	on(event: string, fn: (...args: any[]) => void, context?: unknown): this;
	emit(event: string, ...args: unknown[]): boolean;
	// biome-ignore lint/suspicious/noExplicitAny: Phaser EventEmitter API
	off(event: string, fn?: (...args: any[]) => void, context?: unknown): this;
}
