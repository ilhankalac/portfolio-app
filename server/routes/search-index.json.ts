export default defineEventHandler(async event => (await getSearchIndex(event)).index)
