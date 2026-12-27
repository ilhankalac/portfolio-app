export default defineEventHandler(async event => (await getSearchIndex(event)).indexes.beyond)
