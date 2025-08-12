import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Plus, 
  Send, 
  Eye, 
  Copy, 
  Trash2, 
  Edit, 
  Play,
  Clock,
  CheckCircle2,
  AlertCircle,
  Layers,
  Activity
} from "lucide-react";
import type { Campaign, Contact } from "@shared/schema";

export default function Campaigns() {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [campaignName, setCampaignName] = useState("");
  const [subject, setSubject] = useState("");
  const [htmlContent, setHtmlContent] = useState("");
  const [textContent, setTextContent] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: campaigns, isLoading } = useQuery<Campaign[]>({
    queryKey: ["/api/campaigns"],
  });

  const { data: contacts } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });

  const createCampaignMutation = useMutation({
    mutationFn: async (data: {
      name: string;
      subject: string;
      htmlContent: string;
      textContent: string;
    }) => {
      const response = await apiRequest('POST', '/api/campaigns', data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      toast({
        title: "Campanha criada",
        description: "Sua campanha foi criada com sucesso.",
      });
      setShowCreateModal(false);
      // Reset form
      setCampaignName("");
      setSubject("");
      setHtmlContent("");
      setTextContent("");
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar campanha",
        description: error instanceof Error ? error.message : "Falha ao criar campanha",
        variant: "destructive",
      });
    },
  });

  const sendCampaignMutation = useMutation({
    mutationFn: async (campaignId: string) => {
      const response = await apiRequest('POST', `/api/campaigns/${campaignId}/send`);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/campaigns'] });
      toast({
        title: "Campanha iniciada",
        description: "O envio da campanha foi iniciado com sucesso.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao enviar campanha",
        description: error instanceof Error ? error.message : "Falha ao iniciar envio",
        variant: "destructive",
      });
    },
  });

  const deleteCampaignMutation = useMutation({
    mutationFn: async (campaignId: string) => {
      await apiRequest('DELETE', `/api/campaigns/${campaignId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      toast({
        title: "Campanha excluída",
        description: "A campanha foi removida com sucesso.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao excluir",
        description: error instanceof Error ? error.message : "Falha ao excluir campanha",
        variant: "destructive",
      });
    },
  });

  const handleCreateCampaign = () => {
    if (!campaignName.trim() || !subject.trim() || !textContent.trim()) {
      toast({
        title: "Campos obrigatórios",
        description: "Por favor, preencha todos os campos obrigatórios.",
        variant: "destructive",
      });
      return;
    }

    createCampaignMutation.mutate({
      name: campaignName.trim(),
      subject: subject.trim(),
      htmlContent: htmlContent || `<p>${textContent.replace(/\n/g, '<br>')}</p>`,
      textContent: textContent.trim(),
    });
  };

  const handleSendCampaign = (campaign: Campaign) => {
    if (!contacts || contacts.length === 0) {
      toast({
        title: "Nenhum contato",
        description: "Você precisa ter contatos cadastrados para enviar uma campanha.",
        variant: "destructive",
      });
      return;
    }

    if (window.confirm(`Tem certeza que deseja enviar a campanha "${campaign.name}" para ${contacts.length} contatos?`)) {
      sendCampaignMutation.mutate(campaign.id);
    }
  };

  const handleDeleteCampaign = (campaign: Campaign) => {
    if (window.confirm(`Tem certeza que deseja excluir a campanha "${campaign.name}"?`)) {
      deleteCampaignMutation.mutate(campaign.id);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      sent: { class: "bg-green-100 text-green-800", icon: CheckCircle2 },
      sending: { class: "bg-blue-100 text-blue-800", icon: Activity },
      scheduled: { class: "bg-yellow-100 text-yellow-800", icon: Clock },
      draft: { class: "bg-gray-100 text-gray-800", icon: Edit },
      error: { class: "bg-red-100 text-red-800", icon: AlertCircle },
    };
    
    const variant = variants[status as keyof typeof variants] || variants.draft;
    const Icon = variant.icon;
    
    return (
      <Badge className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${variant.class}`}>
        <Icon className="w-3 h-3 mr-1" />
        <span className="capitalize">{status === 'draft' ? 'Rascunho' : status}</span>
      </Badge>
    );
  };

  const getOpenRate = (campaign: Campaign) => {
    if (campaign.emailsSent === 0) return 0;
    return ((campaign.emailsOpened / campaign.emailsSent) * 100).toFixed(1);
  };

  const getClickRate = (campaign: Campaign) => {
    if (campaign.emailsSent === 0) return 0;
    return ((campaign.emailsClicked / campaign.emailsSent) * 100).toFixed(1);
  };

  if (isLoading) {
    return (
      <div className="p-6" data-testid="campaigns-loading">
        <div className="animate-pulse space-y-6">
          <div className="h-32 bg-white rounded-xl"></div>
          <div className="h-96 bg-white rounded-xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-neutral min-h-full" data-testid="campaigns-page">
      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Card className="bg-white shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total de Campanhas</p>
                <p className="text-3xl font-bold text-gray-900 mt-2" data-testid="stat-total-campaigns">
                  {campaigns?.length || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Layers className="text-primary" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Campanhas Ativas</p>
                <p className="text-3xl font-bold text-gray-900 mt-2" data-testid="stat-active-campaigns">
                  {campaigns?.filter(c => c.status === 'sending' || c.status === 'scheduled').length || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <Activity className="text-secondary" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total de Emails Enviados</p>
                <p className="text-3xl font-bold text-gray-900 mt-2" data-testid="stat-emails-sent">
                  {campaigns?.reduce((sum, c) => sum + c.emailsSent, 0) || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <Send className="text-accent" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Campaigns Table */}
      <Card className="bg-white shadow-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-2">
              <Layers className="w-5 h-5" />
              <span>Campanhas de Email</span>
              <Badge variant="secondary" className="ml-2">
                {campaigns?.length || 0}
              </Badge>
            </CardTitle>
            <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
              <DialogTrigger asChild>
                <Button 
                  className="bg-primary text-white hover:bg-primary/90"
                  data-testid="button-new-campaign"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Nova Campanha
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Criar Nova Campanha</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nome da Campanha</Label>
                    <Input
                      id="name"
                      value={campaignName}
                      onChange={(e) => setCampaignName(e.target.value)}
                      placeholder="Ex: Promoção Black Friday 2024"
                      data-testid="input-campaign-name"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="subject">Assunto do Email</Label>
                    <Input
                      id="subject"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Ex: Ofertas imperdíveis da Black Friday!"
                      data-testid="input-campaign-subject"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="content">Conteúdo do Email</Label>
                    <Textarea
                      id="content"
                      value={textContent}
                      onChange={(e) => setTextContent(e.target.value)}
                      placeholder="Digite o conteúdo do email..."
                      rows={8}
                      className="resize-none"
                      data-testid="textarea-campaign-content"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="html">HTML (Opcional)</Label>
                    <Textarea
                      id="html"
                      value={htmlContent}
                      onChange={(e) => setHtmlContent(e.target.value)}
                      placeholder="<html>...</html> (deixe em branco para usar o conteúdo de texto)"
                      rows={4}
                      className="resize-none font-mono text-sm"
                      data-testid="textarea-campaign-html"
                    />
                  </div>
                  
                  <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-200">
                    <Button 
                      variant="outline" 
                      onClick={() => setShowCreateModal(false)}
                      data-testid="button-cancel-campaign"
                    >
                      Cancelar
                    </Button>
                    <Button 
                      onClick={handleCreateCampaign}
                      disabled={createCampaignMutation.isPending}
                      className="bg-primary text-white hover:bg-primary/90"
                      data-testid="button-create-campaign"
                    >
                      {createCampaignMutation.isPending ? "Criando..." : "Criar Campanha"}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {campaigns && campaigns.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Campanha</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Enviados</TableHead>
                  <TableHead>Taxa Abertura</TableHead>
                  <TableHead>Taxa Cliques</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {campaigns.map((campaign) => (
                  <TableRow key={campaign.id} data-testid={`campaign-row-${campaign.id}`}>
                    <TableCell>
                      <div className="font-medium text-gray-900">{campaign.name}</div>
                      <div className="text-sm text-gray-500 truncate max-w-xs">
                        {campaign.subject}
                      </div>
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(campaign.status)}
                    </TableCell>
                    <TableCell className="text-gray-900">
                      {campaign.emailsSent}
                      {campaign.totalRecipients > 0 && (
                        <span className="text-gray-500 text-sm">
                          /{campaign.totalRecipients}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-gray-900">
                      {getOpenRate(campaign)}%
                    </TableCell>
                    <TableCell className="text-gray-900">
                      {getClickRate(campaign)}%
                    </TableCell>
                    <TableCell className="text-gray-500">
                      {new Date(campaign.createdAt).toLocaleDateString('pt-BR')}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end space-x-1">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          data-testid={`button-view-${campaign.id}`}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        
                        {campaign.status === 'draft' && (
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleSendCampaign(campaign)}
                            disabled={sendCampaignMutation.isPending}
                            className="text-green-600 hover:text-green-700 hover:bg-green-50"
                            data-testid={`button-send-${campaign.id}`}
                          >
                            <Play className="w-4 h-4" />
                          </Button>
                        )}
                        
                        <Button 
                          variant="ghost" 
                          size="sm"
                          data-testid={`button-duplicate-${campaign.id}`}
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                        
                        {campaign.status === 'draft' && (
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleDeleteCampaign(campaign)}
                            disabled={deleteCampaignMutation.isPending}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            data-testid={`button-delete-${campaign.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12 text-gray-500">
              <Layers className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg">Nenhuma campanha encontrada</p>
              <p className="text-sm mb-4">Crie sua primeira campanha para começar</p>
              <Button 
                onClick={() => setShowCreateModal(true)}
                className="bg-primary text-white hover:bg-primary/90"
              >
                <Plus className="w-4 h-4 mr-2" />
                Criar Primeira Campanha
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
