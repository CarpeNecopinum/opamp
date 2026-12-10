import { createPool, createSqlTag, createTypeParserPreset, type DatabasePool } from 'slonik';
import { z } from 'zod';
import { createPgDriverFactory } from '@slonik/pg-driver';
import { DATABASE_URL } from '$app/env/private';

/**
 * Shared `sql` tag with the project's type aliases (`id`, `void` — see
 * https://github.com/gajus/slonik#type-aliases).
 */
export const sql = createSqlTag({
	typeAliases: {
		id: z.object({ id: z.number() }),
		void: z.object({}).strict()
	}
});

/**
 * Slonik's default `int8` parser returns BigInt, which breaks equality checks
 * and Map lookups against numbers (`1n !== 1`) — parse ids as numbers instead.
 */
const typeParsers = createTypeParserPreset().map((parser) =>
	parser.name === 'int8'
		? { ...parser, parse: (value: string) => Number(value) }
		: parser
);

let poolPromise: Promise<DatabasePool> | undefined;

/** Returns the shared Slonik connection pool, created lazily on first use. */
export function getPool(): Promise<DatabasePool> {
	poolPromise ??= createPool(DATABASE_URL, {
		driverFactory: createPgDriverFactory(),
		poolName: 'opamp',
		maxPoolSize: 10,
		typeParsers
	});

	return poolPromise;
}
