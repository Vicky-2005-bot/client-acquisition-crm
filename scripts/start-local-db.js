const EmbeddedPostgres = require('embedded-postgres').default || require('embedded-postgres')
const path = require('path')
const fs = require('fs')

async function run() {
  const dataDir = path.resolve(__dirname, '../.pgdata')
  console.log('Initializing embedded Postgres at:', dataDir)

  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    port: 5433,
    user: 'crm',
    password: 'crm_dev_password',
    authMethod: 'trust',
  })

  try {
    if (!fs.existsSync(dataDir)) {
      console.log('Creating database cluster...')
      await pg.initialise()
    }
    console.log('Starting Postgres on port 5433...')
    await pg.start()
    console.log('Postgres started successfully!')

    // Create database crm_dev if needed
    const { Client } = require('pg')
    const client = new Client({
      host: 'localhost',
      port: 5433,
      user: 'crm',
      database: 'postgres',
    })
    await client.connect()
    const checkDb = await client.query("SELECT 1 FROM pg_database WHERE datname = 'crm_dev'")
    if (checkDb.rows.length === 0) {
      console.log('Creating crm_dev database...')
      await client.query('CREATE DATABASE crm_dev')
      console.log('Database crm_dev created!')
    }
    await client.end()
    console.log('Local PostgreSQL ready for Prisma connections on localhost:5433!')
  } catch (err) {
    console.error('Embedded Postgres error:', err)
  }
}

run()
