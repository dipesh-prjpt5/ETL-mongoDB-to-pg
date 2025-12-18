folder-structure that i might follow 

etl-system/
├── .env
├── .env.example
├── package.json
├── README.md
├── src/
│   ├── config/
│   │   ├── database.js          # MongoDB & PostgreSQL connections
│   │   ├── env.js               # Environment variables loader
│   │   └── logger.js            # Logging setup
│   │
│   ├── database/
│   │   ├── mongodb.js           # MongoDB connection & queries
│   │   ├── postgresql.js        # PostgreSQL connection & queries
│   │   └── migrations.js        # Create PG tables dynamically
│   │
│   ├── etl/
│   │   ├── extractor.js         # Extract from MongoDB
│   │   ├── loader.js            # Load to PostgreSQL
│   │   ├── transformer.js       # Transform data (MongoDB → PG schema)
│   │   └── orchestrator.js      # Main ETL workflow coordinator
│   │
│   ├── scheduler/
│   │   └── cronScheduler.js     # 5-minute sync scheduler
│   │
│   ├── workers/
│   │   └── etlWorker.js         # Worker thread for parallel processing
│   │
│   ├── utils/
│   │   ├── helpers.js           # Utility functions
│   │   └── errors.js            # Custom error classes
│   │
│   └── index.js                 # Application entry point
│
├── logs/
│   └── .gitkeep
│
└── tests/
    └── etl.test.js              # Basic tests
