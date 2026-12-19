// In GraphQL, the client writes the query. So we have to limit how much work a single one can cause.
import { GraphQLError, Kind, type ASTVisitor, type SelectionSetNode, type ValidationContext } from 'graphql'

/** The number of words and brackets in a document. Stops queries that ask for the same thing 1,000 times. */
export const MAX_TOKENS = 1000
export const MAX_DEPTH = 5

/** A validation rule: refuses queries such as city { forecasts { city { forecasts { city ... */
export function limitDepth(context: ValidationContext): ASTVisitor {
  const fragments = new Map<string, number>()

  function getDepth(selectionSet?: SelectionSetNode): number {
    if (!selectionSet) return 0
    return Math.max(
      ...selectionSet.selections.map((node) => {
        if (node.kind === Kind.INLINE_FRAGMENT) return getDepth(node.selectionSet)
        if (node.kind === Kind.FRAGMENT_SPREAD) return getFragmentDepth(node.name.value)
        // Questions about the schema itself, which begin with __, are nested deeply but harmless.
        return node.name.value.startsWith('__') ? 0 : 1 + getDepth(node.selectionSet)
      }),
    )
  }

  function getFragmentDepth(name: string): number {
    if (!fragments.has(name)) {
      fragments.set(name, 0) // so that a fragment that contains itself doesn't go on forever
      fragments.set(name, getDepth(context.getFragment(name)?.selectionSet))
    }
    return fragments.get(name)!
  }

  return {
    OperationDefinition(node) {
      const depth = getDepth(node.selectionSet)
      if (depth > MAX_DEPTH) {
        context.reportError(new GraphQLError(`The query has ${depth} levels, but only ${MAX_DEPTH} are allowed.`, { nodes: node }))
      }
    },
  }
}
