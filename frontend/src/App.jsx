
import { useEffect, useState } from 'react'
import './App.css'

function App() {
  const [page, setPage] = useState('Dashboard')
  const [equipment, setEquipment] = useState(null)
  const [history, setHistory] = useState([])
const [tokenEvents, setTokenEvents] = useState([])
  const [balance, setBalance] = useState('Loading...')
  const [recipient, setRecipient] = useState('Org2MSP')
const [transferAmount, setTransferAmount] = useState('')
const [transferMessage, setTransferMessage] = useState('')
const [transferLoading, setTransferLoading] = useState(false)
  const [apiStatus, setApiStatus] = useState('Checking...')
  const [organization, setOrganization] = useState('org1')
  const [formData, setFormData] = useState({
  equipmentId: '',
  name: '',
  manufacturer: '',
  serialNumber: '',
  year: '2026'
  })

const [registerMessage, setRegisterMessage] = useState('')
const [registerLoading, setRegisterLoading] = useState(false)
const [poData, setPoData] = useState({
  poId: '',
  equipmentId: ''
})

const [poMessage, setPoMessage] = useState('')
const [poLoading, setPoLoading] = useState(false)
const [agreementData, setAgreementData] = useState({
  equipmentId: 'EQ002',
  originalPrice: '2500000',
  discount: '200000',
  finalPrice: '2300000'
})

const [agreementMessage, setAgreementMessage] = useState('')
const [agreementLoading, setAgreementLoading] = useState(false)
  useEffect(() => {
    async function loadData() {
      try {
        const headers = { 'x-organization': organization }

        const [health, equipmentData, historyData] = await Promise.all([
          fetch('http://localhost:3000/health'),
          fetch('http://localhost:3000/equipment/EQ001', { headers }),
          fetch('http://localhost:3000/equipment/EQ001/history', { headers })
        ])

        if (!health.ok || !equipmentData.ok || !historyData.ok) {
          throw new Error('API request failed')
        }

        const h = await health.json()
        const e = await equipmentData.json()
        const t = await historyData.json()

        setApiStatus(h.success ? 'Connected' : 'Unavailable')
        setEquipment(e.equipment)
        setHistory(t.history || [])
        const eventsResponse = await fetch('http://localhost:3000/tokens/events')

if (eventsResponse.ok) {
  const eventsData = await eventsResponse.json()
  setTokenEvents(eventsData.events || [])
}

        if (organization === 'org1' || organization === 'org2') {
          const owner = organization === 'org1' ? 'Org1MSP' : 'Org2MSP'

          const tokenResponse = await fetch(
            `http://localhost:3000/tokens/${owner}/balance`,
            { headers }
          )

          if (!tokenResponse.ok) {
            throw new Error('Wallet request failed')
          }

          const tokenData = await tokenResponse.json()
          setBalance(tokenData.balance)
        } else {
          setBalance('Not available')
        }

      } catch (error) {
        console.error(error)
        setApiStatus('Disconnected')
        setBalance('Unavailable')
      }
    }

    loadData()
  }, [organization])

 async function handleRegisterEquipment(e) {
  e.preventDefault()

  setRegisterLoading(true)
  setRegisterMessage('')

  try {
    const response = await fetch('http://localhost:3000/equipment', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-organization': organization
      },
      body: JSON.stringify(formData)
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Registration failed')
    }

    setEquipment(data.equipment)
    setRegisterMessage('Equipment registered successfully on blockchain!')

    setFormData({
      equipmentId: '',
      name: '',
      manufacturer: '',
      serialNumber: '',
      year: '2026'
    })

  } catch (error) {
    setRegisterMessage(error.message)
  } finally {
    setRegisterLoading(false)
  }
}

async function handleTransfer(e) {
  e.preventDefault()

  setTransferLoading(true)
  setTransferMessage('')

  try {
    const response = await fetch('http://localhost:3000/tokens/transfer', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-organization': organization
      },
      body: JSON.stringify({
        recipient,
        amount: transferAmount
      })
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Transfer failed')
    }

    setTransferMessage('IDC transfer completed successfully!')

    const owner = organization === 'org1' ? 'Org1MSP' : 'Org2MSP'

    const balanceResponse = await fetch(
      `http://localhost:3000/tokens/${owner}/balance`,
      { headers: { 'x-organization': organization } }
    )

    const balanceData = await balanceResponse.json()
    setBalance(balanceData.balance)
    setTransferAmount('')

  } catch (error) {
    setTransferMessage(error.message)
  } finally {
    setTransferLoading(false)
  }
}



async function handleCreatePO(e) {
  e.preventDefault()

  setPoLoading(true)
  setPoMessage('')

  try {
    const response = await fetch('http://localhost:3000/purchase-orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-organization': organization
      },
      body: JSON.stringify(poData)
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Purchase order creation failed')
    }

    setPoMessage('Purchase Order created successfully on blockchain!')

    const equipmentResponse = await fetch(
      `http://localhost:3000/equipment/${poData.equipmentId}`
    )

    const equipmentData = await equipmentResponse.json()

    if (equipmentResponse.ok) {
      setEquipment(equipmentData.equipment)
    }

    setPoData({
      poId: '',
      equipmentId: ''
    })

  } catch (error) {
    setPoMessage(error.message)
  } finally {
    setPoLoading(false)
  }
}


async function handleCreateAgreement(e) {
  e.preventDefault()

  setAgreementLoading(true)
  setAgreementMessage('')

  try {
    const response = await fetch(
      `http://localhost:3000/equipment/${agreementData.equipmentId}/agreement`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-organization': organization
        },
        body: JSON.stringify({
          originalPrice: agreementData.originalPrice,
          discount: agreementData.discount,
          finalPrice: agreementData.finalPrice
        })
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Agreement creation failed')
    }

    setAgreementMessage('Private commercial agreement saved successfully!')

  } catch (error) {
    setAgreementMessage(error.message)
  } finally {
    setAgreementLoading(false)
  }
}

    const menu = [
    { name: 'Dashboard', icon: '▦' },
    ...(organization === 'org1'
      ? [
          { name: 'Equipment', icon: '⚙' },
          { name: 'Procurement', icon: '▤' },
          { name: 'IDC Wallet', icon: '◈' }
        ]
      : organization === 'org2'
      ? [
          { name: 'Procurement', icon: '▤' },
          { name: 'IDC Wallet', icon: '◈' }
        ]
      : [
          { name: 'Inspection', icon: '✓' }
        ]),
    { name: 'Blockchain Explorer', icon: '⛓' }
  ]


  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">I</div>
          <div>
            <h2>IndusChain</h2>
            <span>PROCUREMENT NETWORK</span>
          </div>
        </div>

        <div className="menu-label">WORKSPACE</div>

        <nav>
          {menu.map(item => (
            <button
              key={item.name}
              className={page === item.name ? 'menu-item active' : 'menu-item'}
              onClick={() => setPage(item.name)}
            >
              <span>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="network-card">
            <span className="online-dot"></span>
            <div>
              <strong>Fabric Network</strong>
              <small>Hyperledger Fabric 2.5</small>
            </div>
          </div>
          <p>Industrial Equipment<br />Blockchain System</p>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <span className="breadcrumb">WORKSPACE /</span>
            <h2>{page}</h2>
          </div>

          <div className="top-actions">
            <select
              value={organization}
              onChange={e => setOrganization(e.target.value)}
            >
              <option value="org1">Org1 · Supplier</option>
              <option value="org2">Org2 · Manufacturer</option>
              <option value="org3">Org3 · Inspector</option>
            </select>
            <div className="avatar">{organization.toUpperCase()}</div>
          </div>
        </header>

        <section className="content">
          <div className="welcome">
            <div>
              <span className="eyebrow">INDUSTRIAL PROCUREMENT PLATFORM</span>
              <h1>{page === 'Dashboard' ? 'Good day, welcome back.' : page}</h1>
              <p>Monitor equipment, procurement and blockchain transactions in one place.</p>
            </div>
            <div className="date-chip">● Live Network</div>
          </div>

          <div className="status-strip">
            <span className={apiStatus === 'Connected' ? 'online-dot' : 'offline-dot'}></span>
            API: {apiStatus}
            <span className="status-divider">|</span>
            Channel: <strong>procurementchannel</strong>
            <span className="status-divider">|</span>
            Identity: <strong>{organization.toUpperCase()}</strong>
          </div>

          {page === 'Dashboard' && (
            <>
              <div className="section-heading">
                <div>
                  <h3>Network overview</h3>
                  <p>Key metrics from your procurement network</p>
                </div>
                <span className="live-label">LIVE DATA</span>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-top"><span>Equipment tracked</span><b>⚙</b></div>
                  <h2>{equipment ? '01' : '—'}</h2>
                  <small>Registered equipment records</small>
                </div>
                <div className="stat-card">
                  <div className="stat-top"><span>Transactions</span><b>↗</b></div>
                  <h2>{history.length || '—'}</h2>
                  <small>Recorded blockchain events</small>
                </div>
                <div className="stat-card">
                  <div className="stat-top"><span>Payment status</span><b>₹</b></div>
                  <h2>{equipment?.paymentStatus || '—'}</h2>
                  <small>Equipment payment tracking</small>
                </div>
                <div className="stat-card">
                  <div className="stat-top"><span>Network status</span><b>◉</b></div>
                  <h2 className="connected-text">{apiStatus}</h2>
                  <small>REST API connectivity</small>
                </div>
              </div>

              <div className="section-heading">
                <div>
                  <h3>Equipment overview</h3>
                  <p>Latest equipment record from the ledger</p>
                </div>
                <button className="text-button" onClick={() => setPage('Equipment')}>View details →</button>
              </div>

              <div className="panel equipment-panel">
                {equipment ? (
                  <>
                    <div className="equipment-info">
                      <div className="equipment-icon">⚙</div>
                      <div>
                        <h3>{equipment.name}</h3>
                        <p>{equipment.manufacturer} · {equipment.serialNumber}</p>
                      </div>
                    </div>
                    <div className="equipment-grid">
                      <div><small>Equipment ID</small><strong>{equipment.equipmentId}</strong></div>
                      <div><small>Current owner</small><strong>{equipment.owner}</strong></div>
                      <div><small>Inspection</small><strong className="green-text">{equipment.inspectionStatus}</strong></div>
                      <div><small>Payment</small><strong className="green-text">{equipment.paymentStatus}</strong></div>
                    </div>
                    <div className="equipment-footer">
                      <span>Current status</span>
                      <span className="status-pill">{equipment.status}</span>
                    </div>
                  </>
                ) : <p>Waiting for equipment data. Check that your API is running.</p>}
              </div>

              <div className="bottom-grid">
                <div className="panel">
                  <div className="panel-heading">
                    <h3>Recent transactions</h3>
                    <button className="text-button" onClick={() => setPage('Blockchain Explorer')}>View all →</button>
                  </div>
                  {history.slice(0, 4).map((item, index) => {
                    let record
                    try { record = JSON.parse(item.value) } catch { record = {} }
                    return (
                      <div className="transaction-row" key={index}>
                        <span className="transaction-icon">✓</span>
                        <div>
                          <strong>{record.status || 'Ledger update'}</strong>
                          <small>{record.equipmentId || 'EQ001'} · Blockchain record</small>
                        </div>
                        <span className="transaction-check">Recorded</span>
                      </div>
                    )
                  })}
                  {history.length === 0 && <p>No transaction data available.</p>}
                </div>

                <div className="panel wallet-panel">
                  <span className="eyebrow">DIGITAL ASSET</span>
                  <h3>IDC Token Wallet</h3>
                  <p>Org1MSP available balance</p>
                  <h2>{Number(balance).toLocaleString('en-IN')} <small>IDC</small></h2>
                  <div className="wallet-footer">1 IDC = ₹1 · Demo token value</div>
                  <button className="wallet-button" onClick={() => setPage('IDC Wallet')}>Open wallet →</button>
                </div>
              </div>
            </>
          )}


{page === 'Equipment' && (
  <div className="panel detail-panel">
    <h3>Register New Equipment</h3>
    <p className="muted">
      Add equipment details to the blockchain ledger.
    </p>

    <form onSubmit={handleRegisterEquipment}>
      <div className="form-group">
        <label>Equipment ID</label>
        <input
          required
          value={formData.equipmentId}
          onChange={(e) => setFormData({ ...formData, equipmentId: e.target.value })}
          placeholder="Example: EQ003"
        />
      </div>

      <div className="form-group">
        <label>Equipment Name</label>
        <input
          required
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="Industrial Generator"
        />
      </div>

      <div className="form-group">
        <label>Manufacturer</label>
        <input
          required
          value={formData.manufacturer}
          onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })}
          placeholder="Siemens"
        />
      </div>

      <div className="form-group">
        <label>Serial Number</label>
        <input
          required
          value={formData.serialNumber}
          onChange={(e) => setFormData({ ...formData, serialNumber: e.target.value })}
          placeholder="SIEMENS2026003"
        />
      </div>

      <div className="form-group">
        <label>Manufacturing Year</label>
        <input
          required
          type="number"
          value={formData.year}
          onChange={(e) => setFormData({ ...formData, year: e.target.value })}
        />
      </div>

      <button type="submit" disabled={registerLoading}>
        {registerLoading ? 'Registering...' : 'Register Equipment'}
      </button>
    </form>

    {registerMessage && <p>{registerMessage}</p>}

    <hr />

    <h3>Current Equipment Details</h3>
    {equipment ? (
      <div className="details-list">
        {Object.entries(equipment).map(([key, value]) => (
          <div key={key}>
            <span>{key}</span>
            <strong>{String(value)}</strong>
          </div>
        ))}
      </div>
    ) : <p>Loading equipment data...</p>}
  </div>
)}


{page === 'Procurement' && (
  <div className="panel detail-panel">
    <h3>Create Purchase Order</h3>
    <p className="muted">
      Org2 Manufacturer can create purchase orders for registered equipment.
    </p>

    <form onSubmit={handleCreatePO}>
      <div className="form-group">
        <label>Purchase Order ID</label>
        <input
          required
          value={poData.poId}
          onChange={(e) => setPoData({ ...poData, poId: e.target.value })}
          placeholder="Example: PO003"
        />
      </div>

      <div className="form-group">
        <label>Equipment ID</label>
        <input
          required
          value={poData.equipmentId}
          onChange={(e) => setPoData({ ...poData, equipmentId: e.target.value })}
          placeholder="Example: EQ004"
        />
      </div>

      <button type="submit" disabled={poLoading || organization !== 'org2'}>
        {poLoading ? 'Creating...' : 'Create Purchase Order'}
      </button>
    </form>

    {poMessage && <p>{poMessage}</p>}
    <hr />

<h3>Private Commercial Agreement</h3>

<p className="muted">
  Only Org1 Supplier and Org2 Manufacturer can access confidential pricing.
</p>

<form onSubmit={handleCreateAgreement}>
  <div className="form-group">
    <label>Equipment ID</label>
    <input
      required
      value={agreementData.equipmentId}
      onChange={(e) =>
        setAgreementData({ ...agreementData, equipmentId: e.target.value })
      }
      placeholder="Example: EQ002"
    />
  </div>

  <div className="form-group">
    <label>Original Price (INR)</label>
    <input
      type="number"
      required
      value={agreementData.originalPrice}
      onChange={(e) =>
        setAgreementData({ ...agreementData, originalPrice: e.target.value })
      }
    />
  </div>

  <div className="form-group">
    <label>Discount (INR)</label>
    <input
      type="number"
      required
      value={agreementData.discount}
      onChange={(e) =>
        setAgreementData({ ...agreementData, discount: e.target.value })
      }
    />
  </div>

  <div className="form-group">
    <label>Final Price (INR)</label>
    <input
      type="number"
      required
      value={agreementData.finalPrice}
      onChange={(e) =>
        setAgreementData({ ...agreementData, finalPrice: e.target.value })
      }
    />
  </div>

  <button
    type="submit"
    disabled={agreementLoading || organization !== 'org1'}
  >
    {agreementLoading ? 'Saving...' : 'Save Private Agreement'}
  </button>
</form>

{agreementMessage && <p>{agreementMessage}</p>}

    <hr />

    <h3>Current Procurement Details</h3>
    <p>Equipment: <strong>{equipment?.name || 'Loading...'}</strong></p>
    <p>Purchase Order: <strong>{equipment?.purchaseOrderId || 'Not created'}</strong></p>
    <p>Payment Status: <strong>{equipment?.paymentStatus || 'Loading...'}</strong></p>
    <p>Ownership: <strong>{equipment?.owner || 'Loading...'}</strong></p>
    <p className="muted">
      Commercial agreement details are available only to authorized organizations through the private data collection.
    </p>
  </div>
)}

          {page === 'Inspection' && (
            <div className="panel detail-panel">
              <h3>Quality inspection</h3>
              <p>Equipment: <strong>{equipment?.equipmentId || 'EQ001'}</strong></p>
              <p>Inspection result: <strong className="green-text">{equipment?.inspectionStatus || 'Loading...'}</strong></p>
              <p>Remarks: <strong>{equipment?.inspectionRemarks || '—'}</strong></p>
              <p className="muted">Inspection records are retrieved from the shared blockchain ledger.</p>
            </div>
          )}


{page === 'IDC Wallet' && (
  <div className="panel detail-panel">
    <span className="eyebrow">TOKEN ACCOUNT</span>
    <h3>IDC Token Wallet</h3>

    <h1>{Number(balance).toLocaleString('en-IN')} IDC</h1>

    <p>Account: {organization === 'org1' ? 'Org1MSP' : 'Org2MSP'}</p>
    <p>Token conversion: 1 IDC = ₹1 (demo value)</p>
    <p className="muted">Balance retrieved from the IDC token chaincode.</p>

    <hr />

    <h3>Transfer IDC Tokens</h3>
    <form onSubmit={handleTransfer}>
      <div className="form-group">
        <label>Recipient Organization</label>
        <select
          value={recipient}
          onChange={e => setRecipient(e.target.value)}
        >
          <option value={organization === 'org1' ? 'Org2MSP' : 'Org1MSP'}>
            {organization === 'org1' ? 'Org2MSP' : 'Org1MSP'}
          </option>
        </select>
      </div>

      <div className="form-group">
        <label>Amount (IDC)</label>
        <input
          type="number"
          min="1"
          step="1"
          required
          value={transferAmount}
          onChange={e => setTransferAmount(e.target.value)}
          placeholder="Enter IDC amount"
        />
      </div>

      <button type="submit" disabled={transferLoading}>
        {transferLoading ? 'Processing...' : 'Transfer IDC'}
      </button>
    </form>

    {transferMessage && <p>{transferMessage}</p>}
  </div>
)}

          {page === 'Blockchain Explorer' && (
            <div className="panel detail-panel">
              <h3>Blockchain transaction explorer</h3>

              <h4>Equipment transactions</h4>
              {history.map((item, index) => {
                let record
                try { record = JSON.parse(item.value) } catch { record = {} }
                return (
                  <div className="explorer-row" key={index}>
                    <div>
                      <strong>{record.status || 'Ledger update'}</strong>
                      <small>{record.equipmentId}</small>
                    </div>
                    <span>{record.owner || '—'}</span>
                    <span className="status-pill">Committed</span>
                  </div>
                )
              })}

              <h4>IDC Token Transfers</h4>
              {tokenEvents.length === 0 && (
                <p>No IDC transfer events available.</p>
              )}

              {tokenEvents.map((event) => (
                <div className="explorer-row" key={event.transactionId}>
                  <div>
                    <strong>IDC Transfer · {event.amount} IDC</strong>
                    <small>From: {event.sender} → To: {event.recipient}</small>
                    <small>Transaction ID: {event.transactionId}</small>
                  </div>
                  <span>Block {event.blockNumber}</span>
                  <span className="status-pill">Committed</span>
                </div>
              ))}
            </div>
          )}

          <footer>IndusChain · Industrial Equipment Blockchain Platform · Powered by Hyperledger Fabric</footer>
        </section>
      </main>
    </div>
  )
}

export default App
