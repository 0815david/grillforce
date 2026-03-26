/**
 * Basis-Interface für alle ECS-Komponenten.
 * Komponenten sind reine Daten — keine Logik.
 */
export interface Component {
	readonly type: string;
}

/**
 * Entity — Container für Komponenten.
 * Hat eine eindeutige ID und eine Map von Component-Typen zu Component-Instanzen.
 */
export class Entity {
	public readonly id: number;
	private static nextId = 0;
	private readonly components = new Map<string, Component>();

	public constructor() {
		this.id = Entity.nextId++;
	}

	/**
	 * Nur für Tests — setzt den ID-Counter zurück.
	 */
	public static resetIdCounter(): void {
		Entity.nextId = 0;
	}

	public addComponent<T extends Component>(component: T): this {
		this.components.set(component.type, component);
		return this;
	}

	public getComponent<T extends Component>(type: string): T | undefined {
		return this.components.get(type) as T | undefined;
	}

	public hasComponent(type: string): boolean {
		return this.components.has(type);
	}

	public removeComponent(type: string): boolean {
		return this.components.delete(type);
	}

	public getAll(): Component[] {
		return Array.from(this.components.values());
	}
}
