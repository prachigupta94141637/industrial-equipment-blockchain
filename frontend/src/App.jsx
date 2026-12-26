import { useEffect, useState } from 'react'
import './App.css'

const API_URL = 'http://localhost:3000'

function App() {
  const [page, setPage] = useState('Dashboard')
  const [equipment, setEquipment] = useState(null)
  const [history, setHistory] = useState([])
  const [tokenEvents, setTokenEvents] = useState([])
  const [balance, setBalance] = useState('Loading...')
  const [apiStatus, setApiStatus] = useState('Checking...')
  const [organization, setOrganization] = useState('org1')

  // The equipment ID shown in the workflow panels.
  const [activeEquipmentId, setActiveEquipmentId] = useState('EQ001')
  const [actionMessage, setActionMessage] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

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

  const [inspectionRemarks, setInspectionRemarks] = useState('')
  const [paymentReference, setPaymentReference] = useState('')

  const [recipient, setRecipient] = useState('Org2MSP')
  const [transferAmount, setTransferAmount] = useState('')
  const [transferMessage, setTransferMessage] = useState('')
  const [transferLoading, setTransferLoading] = useState(false)

  function getHeaders() {
    return { 'x-organization': organization }
  }

  // Load the selected equipment, its ledger history, wallet balance and token events.
  async function loadData(id = activeEquipmentId) {
    if (!id || !id.trim()) {
      setActionMessage('Please enter an equipment ID.')
      return
    }

    setActionLoading(true)
    setActionMessage('')

    try {
      const headers = getHeaders()
      const [healthResponse, equipmentResponse, historyResponse] =
        await Promise.all([
          fetch(`${API_URL}/health`),
          fetch(`${API_URL}/equipment/${encodeURIComponent(id)}`, { headers }),
          fetch(`${API_URL}/equipment/${encodeURIComponent(id)}/history`, { headers })
        ])

      const healthData = await healthResponse.json().catch(() => ({}))
      const equipmentData = await equipmentResponse.json().catch(() => ({}))
      const historyData = await historyResponse.json().catch(() => ({}))

      if (!healthResponse.ok || !healthData.success) {
        throw new Error('Backend API is not available. Check that the backend is running.')
      }
      if (!equipmentResponse.ok) {
        throw new Error(equipmentData.error || `Equipment ${id} was not found.`)
      }
      if (!historyResponse.ok) {
        throw new Error(historyData.error || 'Could not load equipment history.')
      }

      setApiStatus('Connected')
      setEquipment(equipmentData.equipment || null)
      setHistory(historyData.history || [])

      const eventsResponse = await fetch(`${API_URL}/tokens/events`, { headers })
      if (eventsResponse.ok) {
        const eventsData = await eventsResponse.json()
        setTokenEvents(eventsData.events || [])
      }

      if (organization === 'org1' || organization === 'org2') {
        const owner = organization === 'org1' ? 'Org1MSP' : 'Org2MSP'
        const balanceResponse = await fetch(
          `${API_URL}/tokens/${owner}/balance`,
          { headers }
        )

        if (balanceResponse.ok) {
          const balanceData = await balanceResponse.json()
          setBalance(balanceData.balance ?? '—')
        } else {
          setBalance('Unavailable')
        }
      } else {
        setBalance('Not available')
      }
    } catch (error) {
      console.error(error)
      setApiStatus('Disconnected')
      setActionMessage(error.message)
    } finally {
      setActionLoading(false)
    }
  }

  // Reload data when the selected organization changes.
  // Changing the equipment ID in an input does not trigger repeated API calls;
  // use the Load Equipment button to fetch the newly entered ID.
  useEffect(() => {
    loadData(activeEquipmentId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [organization])

  useEffect(() => {
    setRecipient(organization === 'org1' ? 'Org2MSP' : 'Org1MSP')
  }, [organization])

  async function postRequest(path, body) {
    const response = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getHeaders()
      },
      body: JSON.stringify(body)
    })

    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      throw new Error(data.error || data.message || 'The transaction failed.')
    }
    return data
  }

  async function handleRegisterEquipment(event) {
    event.preventDefault()
    setRegisterLoading(true)
    setRegisterMessage('')

    try {
      const data = await postRequest('/equipment', formData)
      const newId = formData.equipmentId
      setActiveEquipmentId(newId)
      setRegisterMessage(data.message || 'Equipment registered successfully on the blockchain.')

      setFormData({
        equipmentId: '',
        name: '',
        manufacturer: '',
        serialNumber: '',
        year: '2026'
      })

      await loadData(newId)
    } catch (error) {
      setRegisterMessage(error.message)
    } finally {
      setRegisterLoading(false)
    }
  }

  async function handleCreatePO(event) {
    event.preventDefault()
    setPoLoading(true)
    setPoMessage('')

    try {
      const data = await postRequest('/purchase-orders', poData)
      const selectedId = poData.equipmentId
      setActiveEquipmentId(selectedId)
      setPoMessage(data.message || 'Purchase order created successfully on the blockchain.')
      setPoData({ poId: '', equipmentId: '' })
      await loadData(selectedId)
    } catch (error) {
      setPoMessage(error.message)
    } finally {
      setPoLoading(false)
    }
  }

  async function handleCreateAgreement(event) {
    event.preventDefault()
    setAgreementLoading(true)
    setAgreementMessage('')

    try {
      const data = await postRequest(
        `/equipment/${encodeURIComponent(agreementData.equipmentId)}/agreement`,
        {
          originalPrice: Number(agreementData.originalPrice),
          discount: Number(agreementData.discount),
          finalPrice: Number(agreementData.finalPrice)
        }
      )
      setAgreementMessage(data.message || 'Private commercial agreement saved successfully.')
    } catch (error) {
      setAgreementMessage(error.message)
    } finally {
      setAgreementLoading(false)
    }
  }

  async function performEquipmentAction(endpoint, body = {}) {
    if (!activeEquipmentId.trim()) {
      setActionMessage('Please enter an equipment ID.')
      return
    }

    setActionLoading(true)
    setActionMessage('')

    try {
      const data = await postRequest(
        `/equipment/${encodeURIComponent(activeEquipmentId)}/${endpoint}`,
        body
      )

      if (data.equipment) {
        setEquipment(data.equipment)
      }

      setActionMessage(data.message || 'Transaction submitted successfully.')
      await loadData(activeEquipmentId)
    } catch (error) {
      setActionMessage(error.message)
    } finally {
      setActionLoading(false)
    }
  }

  async function handleDispatch() {
    await performEquipmentAction('dispatch')
  }

  async function handleInspection(result) {
    if (!inspectionRemarks.trim()) {
      setActionMessage('Please enter inspection remarks before submitting.')
      return
    }

    await performEquipmentAction('inspection', {
      result,
      remarks: inspectionRemarks
    })
  }

  async function handlePayment(event) {
    event.preventDefault()

    if (!paymentReference.trim()) {
      setActionMessage('Please enter a payment reference.')
      return
    }

    await performEquipmentAction('payment', { paymentReference })
  }

  async function handleOwnershipTransfer() {
    await performEquipmentAction('transfer')
  }

  async function handleTransfer(event) {
    event.preventDefault()
    setTransferLoading(true)
    setTransferMessage('')

    try {
      await postRequest('/tokens/transfer', {
        recipient,
        amount: transferAmount
      })

      setTransferMessage('IDC token transfer completed successfully.')
      setTransferAmount('')
      await loadData(activeEquipmentId)
    } catch (error) {
      setTransferMessage(error.message)
    } finally {
      setTransferLoading(false)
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
              onChange={event => setOrganization(event.target.value)}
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

          {actionMessage && (
            <div className="panel">
              <p>{actionMessage}</p>
            </div>
          )}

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
                  <small>Loaded equipment record</small>
                </div>
                <div className="stat-card">
                  <div className="stat-top"><span>Transactions</span><b>↗</b></div>
                  <h2>{history.length || '—'}</h2>
                  <small>Events for the selected equipment</small>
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
                  <p>Latest loaded equipment record</p>
                </div>
                <button className="text-button" onClick={() => setPage('Equipment')}>
                  View details →
                </button>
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
                ) : (
                  <p>No equipment loaded. Check the equipment ID and backend.</p>
                )}
              </div>

              <div className="bottom-grid">
                <div className="panel">
                  <div className="panel-heading">
                    <h3>Recent transactions</h3>
                    <button className="text-button" onClick={() => setPage('Blockchain Explorer')}>
                      View all →
                    </button>
                  </div>
                  {history.slice(0, 4).map((item, index) => {
                    let record = {}
                    try {
                      record = typeof item.value === 'string'
                        ? JSON.parse(item.value)
                        : (item.value || {})
                    } catch {
                      record = {}
                    }

                    return (
                      <div className="transaction-row" key={item.tx_id || index}>
                        <span className="transaction-icon">✓</span>
                        <div>
                          <strong>{record.status || 'Ledger update'}</strong>
                          <small>{record.equipmentId || activeEquipmentId} · Blockchain record</small>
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
                  <p>{organization === 'org1' ? 'Org1MSP' : organization === 'org2' ? 'Org2MSP' : 'Inspector'} available balance</p>
                  <h2>{balance} <small>IDC</small></h2>
                  <div className="wallet-footer">1 IDC = ₹1 · Demo token value</div>
                  {organization !== 'org3' && (
                    <button className="wallet-button" onClick={() => setPage('IDC Wallet')}>
                      Open wallet →
                    </button>
                  )}
                </div>
              </div>
            </>
          )}

          {page === 'Equipment' && (
            <div className="panel detail-panel">
              <h3>Register New Equipment</h3>
              <p className="muted">Org1 Supplier can add equipment details to the blockchain ledger.</p>

              <form onSubmit={handleRegisterEquipment}>
                <div className="form-group">
                  <label>Equipment ID</label>
                  <input
                    required
                    value={formData.equipmentId}
                    onChange={event => setFormData({ ...formData, equipmentId: event.target.value })}
                    placeholder="Example: EQ003"
                  />
                </div>

                <div className="form-group">
                  <label>Equipment Name</label>
                  <input
                    required
                    value={formData.name}
                    onChange={event => setFormData({ ...formData, name: event.target.value })}
                    placeholder="Industrial Generator"
                  />
                </div>

                <div className="form-group">
                  <label>Manufacturer</label>
                  <input
                    required
                    value={formData.manufacturer}
                    onChange={event => setFormData({ ...formData, manufacturer: event.target.value })}
                    placeholder="Siemens"
                  />
                </div>

                <div className="form-group">
                  <label>Serial Number</label>
                  <input
                    required
                    value={formData.serialNumber}
                    onChange={event => setFormData({ ...formData, serialNumber: event.target.value })}
                    placeholder="SIEMENS2026003"
                  />
                </div>

                <div className="form-group">
                  <label>Manufacturing Year</label>
                  <input
                    required
                    type="number"
                    min="1900"
                    max="2100"
                    value={formData.year}
                    onChange={event => setFormData({ ...formData, year: event.target.value })}
                  />
                </div>

                <button type="submit" disabled={registerLoading || organization !== 'org1'}>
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
              ) : (
                <p>No equipment details loaded.</p>
              )}
            </div>
          )}

          {page === 'Procurement' && (
            <div className="panel detail-panel">
              <h3>Create Purchase Order</h3>
              <p className="muted">Org2 Manufacturer can create purchase orders for registered equipment.</p>

              <form onSubmit={handleCreatePO}>
                <div className="form-group">
                  <label>Purchase Order ID</label>
                  <input
                    required
                    value={poData.poId}
                    onChange={event => setPoData({ ...poData, poId: event.target.value })}
                    placeholder="Example: PO003"
                  />
                </div>

                <div className="form-group">
                  <label>Equipment ID</label>
                  <input
                    required
                    value={poData.equipmentId}
                    onChange={event => setPoData({ ...poData, equipmentId: event.target.value })}
                    placeholder="Example: EQ003"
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
                Confidential pricing is stored in the Fabric private data collection.
              </p>

              <form onSubmit={handleCreateAgreement}>
                <div className="form-group">
                  <label>Equipment ID</label>
                  <input
                    required
                    value={agreementData.equipmentId}
                    onChange={event => setAgreementData({ ...agreementData, equipmentId: event.target.value })}
                    placeholder="Example: EQ003"
                  />
                </div>

                <div className="form-group">
                  <label>Original Price (INR)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={agreementData.originalPrice}
                    onChange={event => setAgreementData({ ...agreementData, originalPrice: event.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Discount (INR)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={agreementData.discount}
                    onChange={event => setAgreementData({ ...agreementData, discount: event.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Final Price (INR)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={agreementData.finalPrice}
                    onChange={event => setAgreementData({ ...agreementData, finalPrice: event.target.value })}
                  />
                </div>

                <button type="submit" disabled={agreementLoading || organization !== 'org1'}>
                  {agreementLoading ? 'Saving...' : 'Save Private Agreement'}
                </button>
              </form>
              {agreementMessage && <p>{agreementMessage}</p>}

              <hr />
              <h3>Equipment Workflow Actions</h3>
              <div className="form-group">
                <label>Equipment ID to work on</label>
                <input
                  value={activeEquipmentId}
                  onChange={event => setActiveEquipmentId(event.target.value)}
                  placeholder="Example: EQ003"
                />
              </div>

              <button type="button" onClick={() => loadData(activeEquipmentId)} disabled={actionLoading}>
                {actionLoading ? 'Loading...' : 'Load Equipment'}
              </button>

              {organization === 'org1' && (
                <>
                  <button type="button" onClick={handleDispatch} disabled={actionLoading}>
                    Dispatch Equipment
                  </button>
                  <button type="button" onClick={handleOwnershipTransfer} disabled={actionLoading}>
                    Transfer Ownership to Org2
                  </button>
                </>
              )}

              {organization === 'org2' && (
                <form onSubmit={handlePayment}>
                  <div className="form-group">
                    <label>Payment Reference</label>
                    <input
                      required
                      value={paymentReference}
                      onChange={event => setPaymentReference(event.target.value)}
                      placeholder="Example: IDC-TX-PO003"
                    />
                  </div>
                  <button type="submit" disabled={actionLoading}>
                    Record Payment
                  </button>
                </form>
              )}

              {actionMessage && <p>{actionMessage}</p>}

              <hr />
              <h3>Current Procurement Details</h3>
              <p>Equipment: <strong>{equipment?.name || 'Not loaded'}</strong></p>
              <p>Equipment ID: <strong>{equipment?.equipmentId || activeEquipmentId}</strong></p>
              <p>Purchase Order: <strong>{equipment?.purchaseOrderId || 'Not created'}</strong></p>
              <p>Inspection: <strong>{equipment?.inspectionStatus || '—'}</strong></p>
              <p>Payment Status: <strong>{equipment?.paymentStatus || '—'}</strong></p>
              <p>Ownership: <strong>{equipment?.owner || '—'}</strong></p>
            </div>
          )}

          {page === 'Inspection' && (
            <div className="panel detail-panel">
              <h3>Quality Inspection – Org3</h3>
              <p className="muted">The independent inspector records the inspection result on the blockchain.</p>

              <div className="form-group">
                <label>Equipment ID</label>
                <input
                  value={activeEquipmentId}
                  onChange={event => setActiveEquipmentId(event.target.value)}
                  placeholder="Example: EQ003"
                />
              </div>

              <button type="button" onClick={() => loadData(activeEquipmentId)} disabled={actionLoading}>
                Load Equipment
              </button>

              <p>Current status: <strong>{equipment?.status || 'Not loaded'}</strong></p>
              <p>Inspection status: <strong>{equipment?.inspectionStatus || 'Not loaded'}</strong></p>
              <p>Previous remarks: <strong>{equipment?.inspectionRemarks || '—'}</strong></p>

              <div className="form-group">
                <label>Inspection Remarks</label>
                <textarea
                  required
                  value={inspectionRemarks}
                  onChange={event => setInspectionRemarks(event.target.value)}
                  placeholder="Describe the inspection result"
                />
              </div>

              <button
                type="button"
                disabled={actionLoading || organization !== 'org3'}
                onClick={() => handleInspection('APPROVED')}
              >
                {actionLoading ? 'Processing...' : 'Approve Equipment'}
              </button>

              <button
                type="button"
                disabled={actionLoading || organization !== 'org3'}
                onClick={() => handleInspection('REJECTED')}
              >
                Reject Equipment
              </button>

              {actionMessage && <p>{actionMessage}</p>}
            </div>
          )}

          {page === 'IDC Wallet' && (
            <div className="panel detail-panel">
              <span className="eyebrow">TOKEN ACCOUNT</span>
              <h3>IDC Token Wallet</h3>
              <h1>{balance} IDC</h1>
              <p>Account: {organization === 'org1' ? 'Org1MSP' : 'Org2MSP'}</p>
              <p>Token conversion: 1 IDC = ₹1 (demo value)</p>
              <p className="muted">IDC is a demonstration token, not a real bank payment.</p>

              <hr />
              <h3>Transfer IDC Tokens</h3>
              <form onSubmit={handleTransfer}>
                <div className="form-group">
                  <label>Recipient Organization</label>
                  <select
                    value={recipient}
                    onChange={event => setRecipient(event.target.value)}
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
                    onChange={event => setTransferAmount(event.target.value)}
                    placeholder="Enter IDC amount"
                  />
                </div>

                <button type="submit" disabled={transferLoading || organization === 'org3'}>
                  {transferLoading ? 'Processing...' : 'Transfer IDC'}
                </button>
              </form>
              {transferMessage && <p>{transferMessage}</p>}
            </div>
          )}

          {page === 'Blockchain Explorer' && (
            <div className="panel detail-panel">
              <h3>Blockchain Transaction Explorer</h3>
              <div className="form-group">
                <label>Equipment ID</label>
                <input
                  value={activeEquipmentId}
                  onChange={event => setActiveEquipmentId(event.target.value)}
                />
              </div>
              <button type="button" onClick={() => loadData(activeEquipmentId)} disabled={actionLoading}>
                Refresh Transactions
              </button>

              <h4>Equipment Transactions</h4>
              {history.length === 0 && <p>No equipment history available for this ID.</p>}

              {history.map((item, index) => {
                let record = {}
                try {
                  record = typeof item.value === 'string'
                    ? JSON.parse(item.value)
                    : (item.value || {})
                } catch {
                  record = {}
                }

                const seconds = item.timestamp?.seconds
                const timestamp = seconds
                  ? new Date(Number(seconds) * 1000).toLocaleString()
                  : 'Not available'

                return (
                  <div className="explorer-row" key={item.tx_id || index}>
                    <div>
                      <strong>{record.status || 'Ledger update'}</strong>
                      <small>Equipment: {record.equipmentId || activeEquipmentId}</small>
                      <small>Transaction ID: {item.tx_id || 'Not available'}</small>
                      <small>Time: {timestamp}</small>
                    </div>
                    <span>{record.owner || '—'}</span>
                    <span className="status-pill">{item.is_delete ? 'Deleted' : 'Recorded'}</span>
                  </div>
                )
              })}

              <hr />
              <h4>IDC Token Transfers</h4>
              {tokenEvents.length === 0 && <p>No IDC transfer events available.</p>}

              {tokenEvents.map(event => (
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

          <footer>
            IndusChain · Industrial Equipment Blockchain Platform · Powered by Hyperledger Fabric
          </footer>
        </section>
      </main>
    </div>
  )
}

export default App
