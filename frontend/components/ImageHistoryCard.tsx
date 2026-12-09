import Image from 'next/image';
import * as React from 'react';
import Button from '@mui/joy/Button';
import Modal from '@mui/joy/Modal';
import ModalClose from '@mui/joy/ModalClose';
import Sheet from '@mui/joy/Sheet';
import { FaDownload } from 'react-icons/fa';
import { MdDeleteForever } from 'react-icons/md';
import { apiFetch } from '@/lib/api';

interface ImageHistoryProps {
  id: string | number;
  imageName: string;
  imageUrl: string;
  status?: string;
  onDelete?: (id: string | number) => void;
}

export default function ImageHistoryCard({ id, imageName, status, onDelete }: ImageHistoryProps) {
  const [open, setOpen] = React.useState(false);
  const [url, setUrl] = React.useState('');
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [deleted, setDeleted] = React.useState(false);
  const pending = status === 'pending-delete';

  React.useEffect(() => {
    if (!open || pending) return;
    const controller = new AbortController();
    let media = '';
    apiFetch('/api/history/download/' + encodeURIComponent(id), { signal: controller.signal })
      .then(response => response.blob())
      .then(blob => {
        if (!controller.signal.aborted) {
          media = URL.createObjectURL(blob);
          setUrl(media);
        }
      })
      .catch(failure => { if (!controller.signal.aborted) setError(failure.message); });
    return () => { controller.abort(); if (media) URL.revokeObjectURL(media); };
  }, [id, open, pending]);

  function close() { setOpen(false); setUrl(''); setError(''); }

  function handleDownload() {
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.download = imageName;
    link.click();
  }

  async function handleDelete() {
    if (busy) return;
    setBusy(true);
    try {
      await apiFetch('/api/history/delete/' + encodeURIComponent(id), {method: 'DELETE'});
      close();
      setDeleted(true);
      onDelete?.(id);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Gagal menghapus gambar.');
    } finally { setBusy(false); }
  }

  if (deleted) return null;
  return (
    <div className="p-3 shadow-sm flex justify-between bg-white rounded-md border items-center ">
      <p className="text-base text-[#00726B]">{imageName}</p>
      <div>
        <React.Fragment>
          <Button
            variant="outlined"
            color="neutral"
            onClick={() => setOpen(true)}
          >
            {pending ? "Coba hapus kembali" : "Lihat"}
          </Button>
          <Modal
            open={open}
            onClose={close}
            sx={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              zIndex: 999999,
              p: 2,
            }}
          >
            <Sheet
              variant="plain"
              sx={{
                width: 700,
                borderRadius: "md",
                p: 3,
                boxShadow: "lg",
              }}
            >
              <ModalClose
                variant="plain"
                sx={{ m: 1 }}
                onClick={close}
              />
              <div className="px-4 py-2 mt-10  mx-auto">
                <div className="mb-5">
                  <p className="text-base text-[#00726B]">{imageName}</p>
                  {url && <Image
                    src={url}
                    unoptimized
                    alt={"plot image"}
                    width={500}
                    height={500}
                  />}
                  {error && <p role="alert">{error}</p>}
                </div>
                <div className="flex flex-row gap-3 items-end">
                  {!pending && <button
                    aria-label="Unduh grafik"
                    disabled={!url}
                    onClick={handleDownload}
                    className=" bg-[#00726B] py-2 px-10 rounded-lg hover:-translate-y-1 transition-all duration-500 text-white font-semibold mb-2"
                  >
                    <FaDownload size={16} />
                  </button>}
                  <button
                    aria-label="Hapus grafik"
                    disabled={busy}
                    onClick={handleDelete}
                    className=" bg-red-600 py-2 px-10 rounded-lg hover:-translate-y-1 transition-all duration-500 text-white font-semibold mb-2"
                  >
                    <MdDeleteForever size={16} />
                  </button>
                </div>
              </div>
            </Sheet>
          </Modal>
        </React.Fragment>
      </div>
    </div>
  );
}
