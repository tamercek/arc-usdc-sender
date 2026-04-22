'use client';

import { useEffect, useState } from 'react';
import { ethers } from 'ethers';

const USDC_CONTRACT = '0x3600000000000000000000000000000000000000';

const ABI = [
  'function transfer(address to, uint256 amount) returns (bool)',
  'function balanceOf(address account) view returns (uint256)',
  'function decimals() view returns (uint8)',
];

export default function Home() {
  const [account, setAccount] = useState<string | null>(null);
  const [to, setTo] = useState('');
  const [amount, setAmount] = useState('');
  const [balance, setBalance] = useState<string>('0');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [txHash, setTxHash] = useState('');

  const getProvider = () => {
    if (!(window as any).ethereum) {
      throw new Error('MetaMask bulunamadı');
    }
    return new ethers.BrowserProvider((window as any).ethereum);
  };

  const loadBalance = async (walletAddress: string) => {
    try {
      const provider = getProvider();
      const contract = new ethers.Contract(USDC_CONTRACT, ABI, provider);

      const decimals = await contract.decimals();
      const rawBalance = await contract.balanceOf(walletAddress);
      const formattedBalance = ethers.formatUnits(rawBalance, decimals);

      setBalance(formattedBalance);
    } catch (error) {
      console.error(error);
      setMessage('Bakiye alınamadı');
    }
  };

  const connectWallet = async () => {
    try {
      setMessage('');
      const provider = getProvider();
      const accounts = await provider.send('eth_requestAccounts', []);
      const wallet = accounts[0];

      setAccount(wallet);
      await loadBalance(wallet);
    } catch (error: any) {
      console.error(error);
      setMessage(error?.shortMessage || error?.message || 'Cüzdan bağlanamadı');
    }
  };

  const sendUSDC = async () => {
    try {
      setMessage('');
      setTxHash('');

      if (!account) {
        setMessage('Önce cüzdanı bağla');
        return;
      }

      if (!ethers.isAddress(to)) {
        setMessage('Geçerli bir alıcı adresi gir');
        return;
      }

      if (!amount || Number(amount) <= 0) {
        setMessage('Geçerli bir miktar gir');
        return;
      }

      setLoading(true);

      const provider = getProvider();
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(USDC_CONTRACT, ABI, signer);

      const decimals = await contract.decimals();

      const tx = await contract.transfer(
        to,
        ethers.parseUnits(amount, decimals)
      );

      setTxHash(tx.hash);
      setMessage('İşlem gönderildi, onay bekleniyor...');

      await tx.wait();

      setMessage('USDC başarıyla gönderildi');
      setAmount('');
      await loadBalance(account);
    } catch (error: any) {
      console.error(error);
      setMessage(error?.shortMessage || error?.message || 'İşlem başarısız oldu');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (account) {
      loadBalance(account);
    }
  }, [account]);

  return (
    <main className="min-h-screen bg-gray-100 p-6">
      <div className="mx-auto mt-10 max-w-xl rounded-2xl bg-white p-6 shadow-md">
        <h1 className="mb-2 text-3xl font-bold">Arc USDC Sender</h1>
        <p className="mb-6 text-sm text-gray-600">
          Arc Testnet üzerinde test USDC gönder
        </p>

        {!account ? (
          <button
            onClick={connectWallet}
            className="rounded-xl bg-black px-4 py-3 text-white"
          >
            Connect Wallet
          </button>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl bg-gray-100 p-4">
              <p className="text-sm text-gray-500">Bağlı Cüzdan</p>
              <p className="break-all font-medium">{account}</p>
            </div>

            <div className="rounded-xl bg-gray-100 p-4">
              <p className="text-sm text-gray-500">USDC Bakiye</p>
              <p className="font-medium">{balance}</p>
            </div>

            <input
              type="text"
              placeholder="Alıcı adresi"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full rounded-xl border p-3 outline-none"
            />

            <input
              type="number"
              step="0.01"
              placeholder="Miktar"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-xl border p-3 outline-none"
            />

            <button
              onClick={sendUSDC}
              disabled={loading}
              className="w-full rounded-xl bg-blue-600 px-4 py-3 text-white disabled:opacity-50"
            >
              {loading ? 'Gönderiliyor...' : 'USDC Gönder'}
            </button>

            {message && (
              <div className="rounded-xl bg-gray-100 p-3 text-sm text-gray-700">
                {message}
              </div>
            )}

            {txHash && (
              <a
                href={`https://testnet.arcscan.app/tx/${txHash}`}
                target="_blank"
                rel="noreferrer"
                className="block text-sm text-blue-600 underline"
              >
                İşlemi ArcScan’de görüntüle
              </a>
            )}
          </div>
        )}
      </div>
    </main>
  );
}