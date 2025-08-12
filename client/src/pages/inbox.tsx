import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ConversationThread } from "@/components/conversation-thread";
import { EmailComposer } from "@/components/email-composer";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Search, 
  Mail, 
  Send, 
  Plus,
  MessageSquare,
  Clock,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import type { ContactWithMessages, Message } from "@shared/schema";

export default function Inbox() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedContact, setSelectedContact] = useState<ContactWithMessages | null>(null);
  const [showComposer, setShowComposer] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: conversations, isLoading } = useQuery<ContactWithMessages[]>({
    queryKey: ["/api/conversations"],
  });

  const syncMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('POST', '/api/sync-messages');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/conversations'] });
      queryClient.invalidateQueries({ queryKey: ['/api/messages'] });
      toast({
        title: "Sincronização concluída",
        description: "Novas mensagens foram sincronizadas com sucesso.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro na sincronização",
        description: error instanceof Error ? error.message : "Falha ao sincronizar mensagens",
        variant: "destructive",
      });
    },
  });

  const filteredConversations = conversations?.filter(conversation => 
    conversation.contactName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    conversation.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    conversation.companyName.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const getLastMessage = (messages: Message[]) => {
    return messages.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )[0];
  };

  const hasUnreadMessages = (messages: Message[]) => {
    return messages.some(msg => 
      msg.direction === 'received' && 
      msg.status !== 'read'
    );
  };

  const getMessageStatusBadge = (message: Message) => {
    if (message.direction === 'received') {
      return (
        <Badge className="bg-blue-100 text-info text-xs">
          <Mail className="w-3 h-3 mr-1" />
          Recebida
        </Badge>
      );
    } else {
      switch (message.status) {
        case 'sent':
          return (
            <Badge className="bg-green-100 text-success text-xs">
              <CheckCircle2 className="w-3 h-3 mr-1" />
              Enviada
            </Badge>
          );
        case 'failed':
          return (
            <Badge className="bg-red-100 text-error text-xs">
              <AlertCircle className="w-3 h-3 mr-1" />
              Erro
            </Badge>
          );
        default:
          return (
            <Badge className="bg-gray-100 text-gray-600 text-xs">
              <Clock className="w-3 h-3 mr-1" />
              Pendente
            </Badge>
          );
      }
    }
  };

  if (isLoading) {
    return (
      <div className="p-6" data-testid="inbox-loading">
        <div className="animate-pulse flex space-x-6 h-full">
          <div className="w-80 bg-white rounded-xl"></div>
          <div className="flex-1 bg-white rounded-xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-neutral min-h-full" data-testid="inbox-page">
      <div className="flex space-x-6 h-full">
        {/* Conversations List */}
        <div className="w-80 bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Conversas</h3>
              <div className="flex space-x-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => syncMutation.mutate()}
                  disabled={syncMutation.isPending}
                  data-testid="button-sync-messages"
                >
                  <MessageSquare className="w-4 h-4" />
                </Button>
                <Button 
                  size="sm"
                  onClick={() => setShowComposer(true)}
                  className="bg-primary text-white hover:bg-primary/90"
                  data-testid="button-new-message"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>
            
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Buscar conversas..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search-conversations"
              />
            </div>
          </div>
          
          <div className="overflow-y-auto max-h-96">
            {filteredConversations.length > 0 ? (
              <div className="divide-y divide-gray-200">
                {filteredConversations.map((conversation) => {
                  const lastMessage = getLastMessage(conversation.messages);
                  const isUnread = hasUnreadMessages(conversation.messages);
                  const isSelected = selectedContact?.id === conversation.id;
                  
                  return (
                    <div
                      key={conversation.id}
                      className={`p-4 cursor-pointer transition-colors hover:bg-gray-50 ${
                        isSelected ? 'bg-blue-50 border-r-2 border-primary' : ''
                      }`}
                      onClick={() => setSelectedContact(conversation)}
                      data-testid={`conversation-${conversation.id}`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                            {conversation.contactName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-900 truncate">
                              {conversation.contactName}
                            </p>
                            <p className="text-sm text-gray-500 truncate">
                              {conversation.companyName}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end space-y-1">
                          {lastMessage && (
                            <p className="text-xs text-gray-500">
                              {new Date(lastMessage.createdAt).toLocaleDateString()}
                            </p>
                          )}
                          {isUnread && (
                            <span className="w-2 h-2 bg-info rounded-full"></span>
                          )}
                        </div>
                      </div>
                      
                      {lastMessage && (
                        <div className="space-y-2">
                          <p className="text-sm text-gray-700 truncate">
                            {lastMessage.subject}
                          </p>
                          <div className="flex items-center justify-between">
                            {getMessageStatusBadge(lastMessage)}
                            <span className="text-xs text-gray-500">
                              {conversation.messages.length} mensagem{conversation.messages.length !== 1 ? 's' : ''}
                            </span>
                          </div>
                        </div>
                      )}
                      
                      {!lastMessage && (
                        <p className="text-sm text-gray-500">Nenhuma mensagem</p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p className="text-lg">
                  {searchTerm ? 'Nenhuma conversa encontrada' : 'Nenhuma conversa'}
                </p>
                <p className="text-sm">
                  {searchTerm ? 'Tente ajustar sua pesquisa' : 'As conversas aparecerão aqui'}
                </p>
              </div>
            )}
          </div>
        </div>
        
        {/* Conversation Thread */}
        <div className="flex-1">
          {selectedContact ? (
            <ConversationThread 
              contact={selectedContact} 
              onClose={() => setSelectedContact(null)}
            />
          ) : (
            <Card className="bg-white shadow-sm h-full">
              <CardContent className="flex items-center justify-center h-full">
                <div className="text-center text-gray-500">
                  <Mail className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p className="text-xl mb-2">Selecione uma conversa</p>
                  <p className="text-sm">Escolha uma conversa da lista para visualizar as mensagens</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
      
      {/* Email Composer Modal */}
      {showComposer && (
        <EmailComposer 
          isOpen={showComposer}
          onClose={() => setShowComposer(false)}
        />
      )}
    </div>
  );
}
