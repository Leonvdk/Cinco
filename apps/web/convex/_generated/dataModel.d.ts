/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type { DataModelFromSchemaDefinition, GenericId } from "convex/server";
import schema from "../schema.js";

/**
 * The names of all tables in your schema.
 */
export type TableNames = keyof DataModel;

/**
 * The DataModel type derived from the schema definition.
 */
export type DataModel = DataModelFromSchemaDefinition<typeof schema>;

/**
 * The type of a document stored in Convex.
 *
 * @typeParam TableName - A string literal type of the table name (e.g. `users`).
 */
export type Doc<TableName extends TableNames> =
	DataModel[TableName]["document"];

/**
 * An identifier for a document in Convex.
 *
 * Convex documents are uniquely identified by their `Id`, which is accessible
 * on the `_id` field. To learn more, see [Document IDs](https://docs.convex.dev/using/document-ids).
 *
 * Documents can be loaded using `db.get(id)` in query and mutation functions.
 *
 * IDs are just strings at runtime, but this type can be used to distinguish them from other
 * strings when type checking.
 *
 * @typeParam TableName - A string literal type of the table name (e.g. `users`).
 */
export type Id<TableName extends TableNames> = GenericId<TableName>;
