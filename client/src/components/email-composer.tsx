import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Send, X, User } from "lucide-react";
import type { Contact } from "@shared/schema";

interface EmailComposerProps {
  isOpen: boolean;
  onClose: () => void;
  defaultRecipient?: Contact;
  replyToSubject?: string;
}

export function EmailComposer({ 
  isOpen, 
  onClose, 
  defaultRecipient,
  replyToSubject 
}: EmailComposerProps) {
  const [selectedContactId, setSelectedContactId] = useState(defaultRecipient?.id || "");
  const [subject, setSubject] = useState(
    replyToSubject ? `Re: ${replyToSubject}` : ""
  );
  const [textContent, setTextContent] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: contacts } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (data: {
      contactId: string;
      subject: string;
      textContent: string;
    }) => {
      const response = await apiRequest('POST', '/api/messages', {
        contactId: data.contactId,
        subject: data.subject,
        htmlContent: `<p>${data.textContent.replace(/\n/g, '<br>')}</p>`,
        textContent: data.textContent,
      });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/conversations'] });
      queryClient.invalidateQueries({ queryKey: ['/api/messages'] });
      toast({
        title: "Email enviado",
        description: "Sua mensagem foi enviada com sucesso.",
      });
      onClose();
      // Reset form
      setSelectedContactId("");
      setSubject("");
      setTextContent("");
    },
    onError: (error) => {
      toast({
        title: "Erro ao enviar",
        description: error instanceof Error ? error.message : "Falha ao enviar mensagem",
        variant: "destructive",
      });
    },
  });

  const handleSend = () => {
    if (!selectedContactId || !subject.trim() || !textContent.trim()) {
      toast({
        title: "Campos obrigatórios",
        description: "Por favor, preencha todos os campos antes de enviar.",
        variant: "destructive",
      });
      return;
    }

    sendMessageMutation.mutate({
      contactId: selectedContactId,
      subject: subject.trim(),
      textContent: textContent.trim(),
    });
  };

  const selectedContact = contacts?.find(c => c.id === selectedContactId);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl" data-testid="email-composer">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Send className="w-5 h-5" />
            <span>Nova Mensagem</span>
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Recipient Selection */}
          <div className="space-y-2">
            <Label htmlFor="recipient">Para</Label>
            {defaultRecipient ? (
              <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                  {defaultRecipient.contactName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <p className="font-medium text-gray-900">{defaultRecipient.contactName}</p>
                  <p className="text-sm text-gray-500">{defaultRecipient.email}</p>
                </div>
              </div>
            ) : (
              <Select value={selectedContactId} onValueChange={setSelectedContactId}>
                <SelectTrigger data-testid="select-recipient">
                  <SelectValue placeholder="Selecione um contato" />
                </SelectTrigger>
                <SelectContent>
                  {contacts?.map((contact) => (
                    <SelectItem key={contact.id} value={contact.id}>
                      <div className="flex items-center space-x-3">
                        <User className="w-4 h-4" />
                        <div>
                          <p className="font-medium">{contact.contactName}</p>
                          <p className="text-sm text-gray-500">{contact.email}</p>
                        </div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Subject */}
          <div className="space-y-2">
            <Label htmlFor="subject">Assunto</Label>
            <Input
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Digite o assunto do email..."
              data-testid="input-subject"
            />
          </div>

          {/* Message Content */}
          <div className="space-y-2">
            <Label htmlFor="content">Mensagem</Label>
            <Textarea
              id="content"
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
              placeholder="Digite sua mensagem..."
              rows={8}
              className="resize-none"
              data-testid="textarea-content"
            />
          </div>

          {/* Preview */}
          {selectedContact && subject && textContent && (
            <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
              <h4 className="font-medium text-gray-900 mb-2">Prévia</h4>
              <div className="space-y-2 text-sm">
                <p><strong>Para:</strong> {selectedContact.contactName} ({selectedContact.email})</p>
                <p><strong>Assunto:</strong> {subject}</p>
                <div className="border-t border-gray-200 pt-2 mt-2">
                  <p className="whitespace-pre-wrap text-gray-700">{textContent}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-200">
          <Button 
            variant="outline" 
            onClick={onClose}
            data-testid="button-cancel"
          >
            <X className="w-4 h-4 mr-2" />
            Cancelar
          </Button>
          <Button 
            onClick={handleSend}
            disabled={sendMessageMutation.isPending || !selectedContactId || !subject.trim() || !textContent.trim()}
            className="bg-primary text-white hover:bg-primary/90"
            data-testid="button-send"
          >
            <Send className="w-4 h-4 mr-2" />
            {sendMessageMutation.isPending ? "Enviando..." : "Enviar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
